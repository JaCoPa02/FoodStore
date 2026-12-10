package com.ciiccstore.foodstore.product.storage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import javax.imageio.ImageReadParam;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.awt.Dimension;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Arrays;
import java.util.Iterator;
import java.util.UUID;

/**
 * Securely stores uploaded product images on the local filesystem.
 *
 * <p>Security measures:
 * <ul>
 *   <li>Validates file content via magic bytes, not just the filename or MIME type.</li>
 *   <li>Accepts only JPEG, PNG, and WEBP. Rejects SVG, HTML, executables, etc.</li>
 *   <li>Enforces a 5 MB maximum file size.</li>
 *   <li>Enforces maximum image dimensions (2000x2000).</li>
 *   <li>Decodes and re-encodes JPEG and PNG to strip metadata (EXIF) and
 *       neutralize malicious payloads. WebP is validated by magic bytes and stored
 *       as-is (no re-encoder available without an extra dependency).</li>
 *   <li>Generates random, unique server-side filenames — the original filename is
 *       never used.</li>
 *   <li>Prevents path traversal by resolving against a fixed root and never
 *       trusting user-supplied path segments.</li>
 * </ul>
 */
@Service
public class FileStorageService {

    private static final int MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
    private static final int MAX_IMAGE_DIMENSION = 2000; // pixels

    // Magic bytes (file signatures) for accepted image types.
    private static final byte[] JPEG_SIGNATURE = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};
    private static final byte[] PNG_SIGNATURE = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};
    private static final byte[] WEBP_RIFF_PREFIX = {(byte) 0x52, 0x49, 0x46, 0x46}; // "RIFF"
    private static final byte[] WEBP_MARKER = {(byte) 0x57, 0x45, 0x42, 0x50}; // "WEBP"

    private final Path rootLocation;
    private final String baseUrlPath;

    public FileStorageService(
            @Value("${app.upload.dir:uploads}") String uploadDir,
            @Value("${app.upload.url-path:/images}") String urlPath
    ) {
        this.rootLocation = Paths.get(uploadDir).toAbsolutePath().normalize();
        this.baseUrlPath = urlPath.startsWith("/") ? urlPath : "/" + urlPath;
        try {
            Files.createDirectories(this.rootLocation);
        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Could not create upload directory: " + this.rootLocation, e);
        }
    }

    /**
     * Validates and saves an uploaded image file.
     *
     * @param file the uploaded file, may be null or empty
     * @return the relative URL path under which the image can be served
     *         (e.g. "/images/a1b2c3d4.png"), or null if no file was provided
     */
    public String saveFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            return null;
        }

        // Enforce size limit before reading content.
        long size = file.getSize();
        if (size > MAX_FILE_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "File too large. Maximum size is 5 MB."
            );
        }

        byte[] content;
        try (InputStream stream = file.getInputStream()) {
            content = stream.readAllBytes();
        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unable to read uploaded file.", e);
        }

        // Determine the image type from magic bytes, not from the filename or
        // the client-supplied MIME type (both are easily spoofed).
        String detectedType = detectImageType(content);
        if (detectedType == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unsupported file type. Only JPEG, PNG, and WEBP images are allowed."
            );
        }

        // Decode, validate dimensions, and re-encode to strip metadata and
        // neutralize payloads. WebP cannot be re-encoded without an extra
        // dependency, so it is validated by magic bytes and stored as-is.
        byte[] processed;
        String extension;
        switch (detectedType) {
            case "jpeg":
                processed = reencodeJpeg(content);
                extension = ".jpg";
                break;
            case "png":
                processed = reencodePng(content);
                extension = ".png";
                break;
            case "webp":
                processed = content;
                extension = ".webp";
                break;
            default:
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Unsupported image type: " + detectedType
                );
        }

        // Generate a random, unique server-side filename.
        String filename = UUID.randomUUID().toString() + extension;
        Path target = this.rootLocation.resolve(filename);

        // Normalize and confirm the resolved path stays within the root.
        // normalize() resolves "." and ".." segments without throwing,
        // which is sufficient to block path traversal attempts.
        Path normalizedTarget = target.normalize();
        Path normalizedRoot = this.rootLocation.normalize();
        if (!normalizedTarget.startsWith(normalizedRoot)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid file path."
            );
        }

        try {
            Files.copy(
                    new ByteArrayInputStream(processed),
                    normalizedTarget,
                    StandardCopyOption.REPLACE_EXISTING
            );
        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Failed to store file: " + filename, e);
        }

        return this.baseUrlPath + "/" + filename;
    }

    /**
     * Deletes a stored image file by its server-side filename.
     * Missing files are tolerated (idempotent).
     */
    public void deleteFile(String fileName) {
        if (fileName == null || fileName.isBlank()) {
            return;
        }
        // Extract just the filename to prevent path traversal.
        String safeName = StringUtils.cleanPath(fileName);
        if (safeName.contains("/") || safeName.contains("\\")) {
            return;
        }
        Path target = this.rootLocation.resolve(safeName);
        try {
            Files.deleteIfExists(target);
        } catch (IOException ignored) {
            // File may already be gone — that's fine.
        }
    }

    // ========================================================================
    // PRIVATE HELPERS
    // ========================================================================

    /**
     * Detects the image type from magic bytes (file signature).
     * Returns "jpeg", "png", "webp", or null if unrecognized.
     */
    private String detectImageType(byte[] content) {
        if (content.length < 16) {
            return null;
        }
        if (startsWith(content, JPEG_SIGNATURE)) {
            return "jpeg";
        }
        if (startsWith(content, PNG_SIGNATURE)) {
            return "png";
        }
        // WebP: RIFF header followed by "WEBP" at offset 8.
        if (startsWith(content, WEBP_RIFF_PREFIX)
                && content.length >= 12
                && startsWith(Arrays.copyOfRange(content, 8, 12), WEBP_MARKER)) {
            return "webp";
        }
        return null;
    }

    private static boolean startsWith(byte[] data, byte[] prefix) {
        if (data.length < prefix.length) {
            return false;
        }
        for (int i = 0; i < prefix.length; i++) {
            if (data[i] != prefix[i]) {
                return false;
            }
        }
        return true;
    }

    /**
     * Decodes a JPEG image, validates dimensions, and re-encodes it to strip
     * metadata (EXIF, comments, etc.) and neutralize malicious payloads.
     */
    private byte[] reencodeJpeg(byte[] content) {
        return reencodeImage(content, "jpg");
    }

    /**
     * Decodes a PNG image, validates dimensions, and re-encodes it to strip
     * metadata and neutralize malicious payloads.
     */
    private byte[] reencodePng(byte[] content) {
        return reencodeImage(content, "png");
    }

    /**
     * Generic decode → validate → re-encode pipeline.
     */
    private byte[] reencodeImage(byte[] content, String formatName) {
        BufferedImage image;
        try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(content))) {
            if (input == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Unable to read image file."
                );
            }
            Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "No image reader available for this file."
                );
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(input);
                ImageReadParam param = reader.getDefaultReadParam();
                image = reader.read(0, param);
            } finally {
                reader.dispose();
            }
        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Corrupted or invalid image file.", e);
        }

        if (image == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Corrupted or invalid image file."
            );
        }

        int width = image.getWidth();
        int height = image.getHeight();
        if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Image dimensions exceed the maximum of "
                            + MAX_IMAGE_DIMENSION + "x" + MAX_IMAGE_DIMENSION
                            + " pixels."
            );
        }

        // Re-encode into a new BufferedImage to strip all metadata.
        BufferedImage clean = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        clean.createGraphics().drawImage(image, 0, 0, null);

        try (ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            if (!ImageIO.write(clean, formatName, output)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Unable to encode image."
                );
            }
            return output.toByteArray();
        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Failed to process image.", e);
        }
    }

    /**
     * Returns the configured upload root directory. Used by the controller to
     * resolve stored image paths for serving.
     */
    public Path getRootLocation() {
        return rootLocation;
    }

    Dimension getImageDimensions(Path imagePath) {
        try (ImageInputStream input = ImageIO.createImageInputStream(imagePath.toFile())) {
            if (input == null) {
                return null;
            }
            Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                return null;
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(input);
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                return new Dimension(width, height);
            } finally {
                reader.dispose();
            }
        } catch (IOException e) {
            return null;
        }
    }
}
