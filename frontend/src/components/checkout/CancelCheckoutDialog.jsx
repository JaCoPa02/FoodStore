import { Button, Dialog, Stack, Typography } from "@mui/material";

export default function CancelCheckoutDialog({ open, onClose, onConfirm }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      slotProps={{
        paper: {
          sx: {
            m: 2,
            width: "calc(100% - 32px)",
            maxWidth: 400,
            borderRadius: 1.5,
            p: { xs: 2.5, sm: 3 },
            backgroundColor: "background.paper",
          },
        },
      }}
    >
      {/* Dialog title */}
      <Typography sx={{ fontSize: 18, fontWeight: 800, lineHeight: 1.4 }}>
        Cancel checkout?
      </Typography>

      {/* Description */}
      <Typography

        color="text.secondary"
        sx={{ lineHeight: 1.6, fontSize: 13, mt: 1 }}
      >
        Your checkout details will be lost. Your items will remain in your cart.
      </Typography>

      {/* Actions */}
      <Stack
        direction={{ xs: "column-reverse", sm: "row" }}
        sx={{
          alignItems: "stretch",
          justifyContent: "flex-end",
          mt: 3,
          gap: 1
        }}
      >
        <Button
          onClick={onClose}
          color="inherit"
          fullWidth
          sx={{
            minHeight: 42,
            px: 2,
            borderRadius: 1,
            fontWeight: 700,
            textTransform: "none",
            whiteSpace: "nowrap",
          }}
        >
          Keep checkout
        </Button>

        <Button
          onClick={onConfirm}
          color="error"
          variant="contained"
          fullWidth
          sx={{
            minHeight: 42,
            px: 2,
            borderRadius: 1,
            fontWeight: 800,
            textTransform: "none",
            whiteSpace: "nowrap",
          }}
        >
          Cancel checkout
        </Button>
      </Stack>
    </Dialog>
  );
}
