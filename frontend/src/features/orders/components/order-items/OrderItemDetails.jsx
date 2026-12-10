import { Box, Stack, Typography } from "@mui/material";

import ProductImage from "./ProductImage";
import BundleContents from "./BundleContents";

export default function OrderItemDetails({ item }) {
  const isBundle = item.components?.length > 0;

  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{
        alignItems: "center",
        minWidth: 0,
        width: "100%",
      }}
    >
      <ProductImage item={item} />

      <Stack
        spacing={isBundle ? 0.75 : 0}
        sx={{
          minWidth: 0,
          flex: 1,
          alignItems: isBundle ? "flex-start" : "center",
          justifyContent: "center",
          textAlign: isBundle ? "left" : "center",
        }}
      >
        <Typography
          variant="body2"
          sx={{
            width: "100%",
            fontWeight: 800,
            lineHeight: 1.4,
            color: "text.primary",
            overflowWrap: "anywhere",
            textAlign: "left",
          }}
        >
          {item.productName}
        </Typography>

        {isBundle && <BundleContents components={item.components} />}
      </Stack>
    </Stack>
  );
}
