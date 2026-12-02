import { Box, IconButton, Stack, Tooltip, Typography } from "@mui/material";

import { Minus, Plus, Trash2 } from "lucide-react";

export function SelectionCard({
  selected,
  onClick,
  icon,
  title,
  description,
  compact = false,
}) {
  return (
    <Box
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.25,
        p: compact ? 1.25 : 1.5,
        minHeight: compact ? 64 : 72,
        borderRadius: 1,
        cursor: "pointer",
        transition: "background-color 160ms ease",
        "&:hover": { backgroundColor: "action.hover" },
        "&:focus-visible": {
          outline: "2px solid",
          outlineColor: "primary.main",
        },
        backgroundColor: selected ? "action.hover" : "transparent",
      }}
    >
      <Box
        sx={{
          width: compact ? 36 : 40,
          height: compact ? 36 : 40,
          display: "grid",
          placeItems: "center",
          color: selected ? "primary.main" : "text.secondary",
        }}
      >
        {icon}
      </Box>

      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography fontSize={compact ? 13 : 14} fontWeight={800}>
          {title}
        </Typography>

        <Typography
          sx={{
            mt: 0.35,
            fontSize: compact ? 11 : 12,
            color: "text.secondary",
          }}
        >
          {description}
        </Typography>
      </Box>

      <Box
        sx={{
          width: 18,
          height: 18,
          borderRadius: "50%",
          border: "2px solid",
          borderColor: selected ? "primary.main" : "text.disabled",
          display: "grid",
          placeItems: "center",
        }}
      >
        {selected && (
          <Box
            sx={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              backgroundColor: "primary.main",
            }}
          />
        )}
      </Box>
    </Box>
  );
}

export function SectionHeading({ icon, title, optional }) {
  return (
    <Stack direction="row" sx={{ alignItems:"center", gap: 1 }}>
      <Box
        sx={{
          display: "grid",
          placeItems: "center",
          color: "primary.main",
        }}
      >
        {icon}
      </Box>

      <Typography fontSize={14} fontWeight={900}>
        {title}
      </Typography>

      {optional && (
        <Typography
          sx={{
            ml: "auto",
            fontSize: 11,
            color: "text.secondary",
          }}
        >
          Optional
        </Typography>
      )}
    </Stack>
  );
}

export function QuantityControls({
  quantity,
  onDecrease,
  onIncrease,
  onRemove,
  compact = false,
}) {
  const buttonSize = compact ? 25 : 23;

  return (
    <Stack
      direction="row"
      gap={compact ? 0.50 : 0.75}
      sx={{
       alignItems: "center",
       justifyContent: "center"
      }}
    >
      <IconButton
        size="small"
        aria-label="Decrease quantity"
        onClick={onDecrease}
        disabled={quantity <= 1}
        sx={{
          width: buttonSize,
          height: buttonSize,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 1,
        }}
      >
        <Minus size={compact ? 13 : 14} />
      </IconButton>

      <Typography
        sx={{
          minWidth: compact ? 18 : 22,
          textAlign: "center",
          fontSize: 16,
          fontWeight: 800,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {quantity}
      </Typography>

      <IconButton
        size="small"
        aria-label="Increase quantity"
        onClick={onIncrease}
        sx={{
          width: buttonSize,
          height: buttonSize,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 1,
        }}
      >
        <Plus size={compact ? 13 : 14} />
      </IconButton>
    </Stack>
  );
}

export function ReceiptRow({ label, value }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 1.5,
        py: 0.65,
        minWidth: 0,
      }}
    >
      <Typography
        sx={{
          fontSize: 13,
          lineHeight: 1.5,
          color: "text.secondary",
          flexShrink: 0,
        }}
      >
        {label}
      </Typography>

      <Typography
        sx={{
          minWidth: 0,
          fontSize: 13,
          lineHeight: 1.5,
          fontWeight: 800,
          color: "text.primary",
          textAlign: "right",
          overflowWrap: "anywhere",
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}
