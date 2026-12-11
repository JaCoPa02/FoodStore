
package com.ciiccstore.foodstore.product.storage;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import javax.imageio.ImageReadParam;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.awt.AlphaComposite;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.util.Arrays;
import java.util.Iterator;
import java.util.Map;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final int MAX_FILE_SIZE = 5 * 1024 * 1024;
    private static final int MAX_IMAGE_DIMENSION = 2000;

    private static final String CLOUDINARY_FOLDER = "foodstore/products";

    private static final byte[] JPEG_SIGNATURE = {
            (byte) 0xFF, (byte) 0xD8, (byte) 0xFF
    };

    private static final byte[] PNG_SIGNATURE = {
            (byte) 0x89, 0x50, 0x4E, 0x47,
            0x0D, 0x0A, 0x1A, 0x0A
    };

    private static final byte[] WEBP_RIFF_PREFIX = {
            0x52, 0x49, 0x46, 0x46
    };

    private static final byte[] WEBP_MARKER = {
            0x57, 0x45, 0x42, 0x50
    };

    private final Cloudinary cloudinary;
    private final boolean configured;

    public FileStorageService(
            @Value("${CLOUDINARY_CLOUD_NAME:}") String cloudName,
            @Value("${CLOUDINARY_API_KEY:}") String apiKey,
            @Value("${CLOUDINARY_API_SECRET:}") String apiSecret
    ) {
        this.configured = !cloudName.isBlank()
                && !apiKey.isBlank()
                && !apiSecret.isBlank();

        this.cloudinary = new Cloudinary(
                ObjectUtils.asMap(
                        "cloud_name", cloudName,
                        "api_key", apiKey,
                        "api_secret", apiSecret,
                        "secure", true
                )
        );
    }

    /**
     * Validates an uploaded image and uploads it to Cloudinary.
     *
     * @return Cloudinary secure HTTPS URL, or null if no file was provided.
     */
    public String saveFile(MultipartFile file) {

        if (file == null || file.isEmpty()) {
            return null;
        }

        if (!configured) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Image storage is not configured."
            );
        }

        if (file.getSize() > MAX_FILE_SIZE) {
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
                    "Unable to read uploaded file.",
                    e
            );
        }

        String detectedType = detectImageType(content);

        if (detectedType == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unsupported file type. Only JPEG, PNG, and WEBP images are allowed."
            );
        }

        byte[] processed;
        String extension;

        switch (detectedType) {
            case "jpeg" -> {
                processed = reencodeJpeg(content);
                extension = ".jpg";
            }
            case "png" -> {
                processed = reencodePng(content);
                extension = ".png";
            }
            case "webp" -> {
                processed = content;
                extension = ".webp";
            }
            default -> throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unsupported image type: " + detectedType
            );
        }

        String publicId = UUID.randomUUID().toString();

        try {
            Map<?, ?> result = cloudinary.uploader().upload(
                    processed,
                    ObjectUtils.asMap(
                            "folder", CLOUDINARY_FOLDER,
                            "public_id", publicId,
                            "resource_type", "image",
                            "overwrite", false,
                            "format", extension.substring(1)
                    )
            );

            Object secureUrl = result.get("secure_url");

            if (!(secureUrl instanceof String url) || url.isBlank()) {
                throw new IllegalStateException(
                        "Cloudinary did not return a secure image URL."
                );
            }

            return url;

        } catch (Exception e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Failed to upload image to cloud storage.",
                    e
            );
        }
    }

    /**
     * Deletes a Cloudinary image using its full secure URL.
     *
     * Non-Cloudinary URLs, including legacy local image paths,
     * are ignored.
     */
    public void deleteFile(String imageUrl) {

        if (imageUrl == null || imageUrl.isBlank() || !configured) {
            return;
        }

        String publicId = extractCloudinaryPublicId(imageUrl);

        if (publicId == null) {
            return;
        }

        try {
            cloudinary.uploader().destroy(
                    publicId,
                    ObjectUtils.asMap(
                            "resource_type", "image",
                            "invalidate", true
                    )
            );
        } catch (Exception ignored) {
            // Deletion is best-effort.
        }
    }

    /**
     * Extracts the public ID from a Cloudinary secure URL.
     */
    private String extractCloudinaryPublicId(String imageUrl) {

        try {
            URI uri = URI.create(imageUrl);

            if (!"https".equalsIgnoreCase(uri.getScheme())
                    || !"res.cloudinary.com".equalsIgnoreCase(uri.getHost())) {
                return null;
            }

            String path = uri.getPath();

            String marker = "/image/upload/";
            int uploadIndex = path.indexOf(marker);

            if (uploadIndex < 0) {
                return null;
            }

            String remaining = path.substring(
                    uploadIndex + marker.length()
            );

            String[] segments = remaining.split("/");

            if (segments.length == 0) {
                return null;
            }

            int startIndex = 0;

            if (segments[0].matches("v\\d+")) {
                startIndex = 1;
            }

            if (startIndex >= segments.length) {
                return null;
            }

            StringBuilder publicId = new StringBuilder();

            for (int i = startIndex; i < segments.length; i++) {

                if (segments[i].isBlank()) {
                    return null;
                }

                if (publicId.length() > 0) {
                    publicId.append("/");
                }

                publicId.append(segments[i]);
            }

            String result = publicId.toString();

            int extensionIndex = result.lastIndexOf('.');

            if (extensionIndex > result.lastIndexOf('/')) {
                result = result.substring(0, extensionIndex);
            }

            if (!result.startsWith(CLOUDINARY_FOLDER + "/")) {
                return null;
            }

            return result;

        } catch (IllegalArgumentException e) {
            return null;
        }
    }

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

        if (startsWith(content, WEBP_RIFF_PREFIX)
                && content.length >= 12
                && startsWith(
                        Arrays.copyOfRange(content, 8, 12),
                        WEBP_MARKER
                )) {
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

    private byte[] reencodeJpeg(byte[] content) {
        return reencodeImage(content, "jpg");
    }

    private byte[] reencodePng(byte[] content) {
        return reencodeImage(content, "png");
    }

    /**
     * Re-encodes images while preserving PNG transparency.
     * JPEG images are placed on a white background because JPEG
     * does not support transparency.
     */
    private byte[] reencodeImage(byte[] content, String formatName) {

        BufferedImage image;

        try (ImageInputStream input = ImageIO.createImageInputStream(
                new ByteArrayInputStream(content)
        )) {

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
                    "Corrupted or invalid image file.",
                    e
            );
        }

        if (image == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Corrupted or invalid image file."
            );
        }

        int width = image.getWidth();
        int height = image.getHeight();

        if (width > MAX_IMAGE_DIMENSION
                || height > MAX_IMAGE_DIMENSION) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Image dimensions exceed the maximum of "
                            + MAX_IMAGE_DIMENSION + "x"
                            + MAX_IMAGE_DIMENSION + " pixels."
            );
        }

        boolean preserveTransparency =
                "png".equalsIgnoreCase(formatName)
                        && image.getColorModel().hasAlpha();

        BufferedImage clean = new BufferedImage(
                width,
                height,
                preserveTransparency
                        ? BufferedImage.TYPE_INT_ARGB
                        : BufferedImage.TYPE_INT_RGB
        );

        Graphics2D graphics = clean.createGraphics();

        try {
            graphics.setComposite(AlphaComposite.Src);

            if ("jpg".equalsIgnoreCase(formatName)) {
                graphics.setColor(Color.WHITE);
                graphics.fillRect(0, 0, width, height);
            }

            graphics.drawImage(image, 0, 0, null);

        } finally {
            graphics.dispose();
        }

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
                    "Failed to process image.",
                    e
            );
        }
    }
}
