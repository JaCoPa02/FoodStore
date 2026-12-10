import { Box, IconButton, Typography } from "@mui/material";

import { ChevronLeft, ChevronRight } from "lucide-react";

export default function OrderPagination({
  currentPage,
  totalPages,
  onPrevious,
  onNext,
}) {
  const safeTotalPages = Math.max(1, totalPages || 1);
  const displayedPage = currentPage + 1;

  const isFirstPage = currentPage <= 0;
  const isLastPage = currentPage >= safeTotalPages - 1;

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 1.5,
        my: 2,
      }}
    >
      <IconButton
        onClick={onPrevious}
        disabled={isFirstPage}
        aria-label="Previous page"
        size="small"
        sx={{
          color: isFirstPage ? "text.disabled" : "primary.main",
        }}
      >
        <ChevronLeft size={20} />
      </IconButton>

      <Typography
        variant="body2"
        sx={{
          fontWeight: 700,
          minWidth: 72,
          textAlign: "center",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        Page {displayedPage} of {safeTotalPages}
      </Typography>

      <IconButton
        onClick={onNext}
        disabled={isLastPage}
        aria-label="Next page"
        size="small"
        sx={{
          color: isLastPage ? "text.disabled" : "primary.main",
        }}
      >
        <ChevronRight size={20} />
      </IconButton>
    </Box>
  );
}
