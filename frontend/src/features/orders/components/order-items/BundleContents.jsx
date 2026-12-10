import { Box, Chip, Stack, Typography } from "@mui/material";
import { Package } from "lucide-react";

export default function BundleContents({ components = [] }) {
  if (!components.length) return null;

  return (
    <Box
      sx={{
        width: "100%",
        p: 1,
        borderRadius: 1,
        bgcolor: "action.hover",
        border: 1,
        borderColor: "divider",
      }}
    >
      <Stack
        direction="row"
        spacing={0.5}
        sx={{
          alignItems: "center",
          mb: 0.5,
        }}
      >
        <Package size={13} />

        <Typography
          variant="caption"
          sx={{
            fontWeight: 800,
            fontSize: "0.68rem",
            color: "text.secondary",
            letterSpacing: 0.4,
            textTransform: "uppercase",
          }}
        >
          Bundle includes
        </Typography>
      </Stack>

      <Stack spacing={0.5}>
        {components.map((component, index) => (
          <Stack
            key={`${component.productId}-${index}`}
            direction="row"
            spacing={1}
            sx={{
              alignItems: "center",
              justifyContent: "space-between",
              minWidth: 0,
            }}
          >
            <Stack
              direction="row"
              spacing={0.75}
              sx={{
                alignItems: "center",
                minWidth: 0,
                flex: 1,
              }}
            >
              <Box
                sx={{
                  width: 5,
                  height: 5,
                  borderRadius: "50%",
                  bgcolor: "primary.main",
                  flexShrink: 0,
                }}
              />

              <Typography
                variant="caption"
                sx={{
                  fontSize: "0.78rem",
                  fontWeight: 600,
                  color: "text.primary",
                  lineHeight: 1.4,
                  overflowWrap: "anywhere",
                }}
              >
                {component.productName}
              </Typography>
            </Stack>

            <Chip
              label={`× ${component.quantityPerBundle}`}
              size="small"
              variant="outlined"
              color="primary"
              sx={{
                height: 21,
                flexShrink: 0,
                fontSize: "0.7rem",
                fontWeight: 800,
                "& .MuiChip-label": {
                  px: 0.75,
                },
              }}
            />
          </Stack>
        ))}
      </Stack>
    </Box>
  );
}
