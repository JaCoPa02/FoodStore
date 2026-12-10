import { Chip } from "@mui/material";

import { formatLabel } from "../utils/orderFormatters";
import { STATUS_COLORS, STATUS_LABELS } from "../constants/orderStatus";
import { memo } from "react";

export default memo(function StatusChip({ status }) {
  return (
    <Chip
      label={STATUS_LABELS[status] || formatLabel(status)}
      color={STATUS_COLORS[status] || "default"}
      size="small"
      sx={{
        fontWeight: 700,
        borderRadius: 1.5,
        maxWidth: "100%",
      }}
    />
  );
});
