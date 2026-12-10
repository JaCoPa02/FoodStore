import { Box } from "@mui/material";
import { Package } from "lucide-react";

export default function ProductImage({ item }) {
  return (
    <Box
      sx={{
        width: { xs: 48, sm: 56 },
        height: { xs: 48, sm: 56 },
        flexShrink: 0,
        borderRadius: 1.5,
        overflow: "hidden",
        bgcolor: "background.paper",
        border: 1,
        borderColor: "divider",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {item.imageUrl ? (
        <Box
          component="img"
          src={item.imageUrl}
          alt={item.productName}
          sx={{
            display: "block",
            width: "100%",
            height: "100%",
            objectFit: "contain",
            objectPosition: "center",
          }}
        />
      ) : (
        <Package size={22} color="gray" />
      )}
    </Box>
  );
}
