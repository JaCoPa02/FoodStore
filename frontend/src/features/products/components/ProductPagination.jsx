import { Box, IconButton, Typography } from "@mui/material";

import { ChevronLeft, ChevronRight } from "lucide-react";

export default function ProductPagination({
  currentPage,
  totalPages,
  onPrevious,
  onNext,
}) {
  const safeTotalPages = Math.max(1, totalPages || 1);

  // currentPage is zero-based: 0, 1, 2...
  // Displayed page number is one-based: 1, 2, 3...
  const displayedPage = currentPage + 1;

  const progress = (displayedPage / safeTotalPages) * 100;

  const isFirstPage = currentPage <= 0;
  const isLastPage = currentPage >= safeTotalPages - 1;

  return (
    <Box
      sx={{
        width: "100%",
        flexShrink: 0,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        mt: 2,
        pb: 1,
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: { xs: 1, sm: 1.5 },
          px: { xs: 1, sm: 1.5 },
          py: 0.75,
          backgroundColor: "background.paper",
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 10,
          boxShadow: "0 2px 5px rgba(0,0,0,0.12)",
        }}
      >
        <IconButton
          onClick={onPrevious}
          disabled={isFirstPage}
          aria-label="Previous products"
          size="small"
          sx={{
            width: 34,
            height: 34,
            color: "text.secondary",
            "&:hover": {
              color: "primary.main",
              backgroundColor: "action.hover",
            },
          }}
        >
          <ChevronLeft size={20} />
        </IconButton>

        <Box
          sx={{
            minWidth: 56,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 0.5,
          }}
        >
          <Typography
            sx={{
              fontSize: 13,
              fontWeight: 800,
              color: "primary.main",
              fontVariantNumeric: "tabular-nums",
              whiteSpace: "nowrap",
              lineHeight: 1.2,
            }}
          >
            {String(displayedPage).padStart(2, "0")}
            {" / "}
            {String(safeTotalPages).padStart(2, "0")}
          </Typography>

          <Box
            sx={{
              width: "100%",
              height: 3,
              borderRadius: 5,
              backgroundColor: "divider",
              overflow: "hidden",
            }}
          >
            <Box
              sx={{
                width: `${progress}%`,
                height: "100%",
                borderRadius: 5,
                backgroundColor: "primary.main",
                transition: "width 350ms ease",
              }}
            />
          </Box>
        </Box>

        <IconButton
          onClick={onNext}
          disabled={isLastPage}
          aria-label="Next products"
          size="small"
          sx={{
            width: 34,
            height: 34,
            color: "text.secondary",
            "&:hover": {
              color: "primary.main",
              backgroundColor: "action.hover",
            },
          }}
        >
          <ChevronRight size={20} />
        </IconButton>
      </Box>
    </Box>
  );
}
