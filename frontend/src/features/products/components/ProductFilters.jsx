import { useState } from "react";

import {
  Box,
  Typography,
  TextField,
  InputAdornment,
  IconButton,
  Checkbox,
  FormControlLabel,
  Radio,
  RadioGroup,
  Divider,
  Button,
  ButtonBase,
} from "@mui/material";

import { Search, X, ChevronDown, SlidersHorizontal, Star } from "lucide-react";

const formatPrice = (value) => `₱${value}`;

const SORT_OPTIONS = [
  { label: "Popular", value: "popular" },
  { label: "Price: Low to high", value: "price-low" },
  { label: "Price: High to low", value: "price-high" },
  { label: "Highest rated", value: "rating" },
];

function FilterSection({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <Box sx={{ minWidth: 0 }}>
      <ButtonBase
        disableRipple
        onClick={() => setOpen((previous) => !previous)}
        aria-expanded={open}
        sx={{
          width: "100%",

          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",

          py: 1.5,

          textAlign: "left",
          cursor: "pointer",
          userSelect: "none",

          backgroundColor: "transparent",

          "&:hover": {
            backgroundColor: "transparent",
          },

          "&:active": {
            backgroundColor: "transparent",
          },
        }}
      >
        <Typography
          sx={{
            fontSize: 13,
            fontWeight: 700,
            color: "text.primary",
          }}
        >
          {title}
        </Typography>

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            color: "text.secondary",

            transform: open ? "rotate(180deg)" : "rotate(0deg)",

            transition: "transform 180ms ease",
          }}
        >
          <ChevronDown size={16} />
        </Box>
      </ButtonBase>

      {open && (
        <Box
          sx={{
            pb: 2,
            minWidth: 0,
          }}
        >
          {children}
        </Box>
      )}
    </Box>
  );
}

export default function ProductFilters({
  categories = [],
  selectedCategory = "All",
  onCategoryChange = () => {},

  search = "",
  onSearchChange = () => {},

  minPrice = 0,
  maxPrice = 1000,
  priceRange = [0, 1000],
  onPriceRangeChange = () => {},

  minRating = 0,
  onMinRatingChange = () => {},

  onlyAvailable = false,
  onOnlyAvailableChange = () => {},

  sortBy = "popular",
  onSortChange = () => {},
}) {
  const [showAllCategories, setShowAllCategories] = useState(true);

  // ------------------------------------
  // Safe price values
  // ------------------------------------

  const parsedMinPrice = Number(minPrice);
  const parsedMaxPrice = Number(maxPrice);

  const safeMinPrice = Number.isFinite(parsedMinPrice) ? parsedMinPrice : 0;

  const safeMaxPrice = Number.isFinite(parsedMaxPrice)
    ? Math.max(parsedMaxPrice, safeMinPrice)
    : Math.max(1000, safeMinPrice);

  const hasValidPriceRange =
    Array.isArray(priceRange) &&
    priceRange.length >= 2 &&
    Number.isFinite(Number(priceRange[0])) &&
    Number.isFinite(Number(priceRange[1]));

  let safePriceRange = hasValidPriceRange
    ? [Number(priceRange[0]), Number(priceRange[1])]
    : [safeMinPrice, safeMaxPrice];

  safePriceRange = [Math.min(...safePriceRange), Math.max(...safePriceRange)];

  safePriceRange = [
    Math.min(Math.max(safePriceRange[0], safeMinPrice), safeMaxPrice),
    Math.min(Math.max(safePriceRange[1], safeMinPrice), safeMaxPrice),
  ];

  // ------------------------------------
  // Safe filter values
  // ------------------------------------

  const safeCategories = Array.isArray(categories) ? categories : [];

  const safeSearch = typeof search === "string" ? search : "";

  const safeSelectedCategory = selectedCategory ?? "All";

  const parsedRating = Number(minRating);

  const safeMinRating = Number.isFinite(parsedRating) ? parsedRating : 0;

  const safeOnlyAvailable = Boolean(onlyAvailable);

  const safeSortBy = typeof sortBy === "string" ? sortBy : "popular";

  // ------------------------------------
  // Active filter detection
  // ------------------------------------

  const hasFilters =
    safeSearch.trim() !== "" ||
    safeSelectedCategory !== "All" ||
    safePriceRange[0] > safeMinPrice ||
    safePriceRange[1] < safeMaxPrice ||
    safeMinRating > 0 ||
    safeOnlyAvailable ||
    safeSortBy !== "popular";

  // ------------------------------------
  // Price input handlers
  // ------------------------------------

  const handleMinPriceChange = (event) => {
    const value = event.target.value;

    if (value === "") {
      onPriceRangeChange([safeMinPrice, safePriceRange[1]]);
      return;
    }

    const parsedValue = Number(value);

    if (!Number.isFinite(parsedValue)) {
      return;
    }

    const nextMin = Math.min(
      Math.max(parsedValue, safeMinPrice),
      safePriceRange[1],
      safeMaxPrice,
    );

    onPriceRangeChange([nextMin, safePriceRange[1]]);
  };

  const handleMaxPriceChange = (event) => {
    const value = event.target.value;

    if (value === "") {
      onPriceRangeChange([safePriceRange[0], safeMaxPrice]);
      return;
    }

    const parsedValue = Number(value);

    if (!Number.isFinite(parsedValue)) {
      return;
    }

    const nextMax = Math.max(
      Math.min(parsedValue, safeMaxPrice),
      safePriceRange[0],
      safeMinPrice,
    );

    onPriceRangeChange([safePriceRange[0], nextMax]);
  };

  // ------------------------------------
  // Reset filters
  // ------------------------------------

  const clearFilters = () => {
    onSearchChange("");
    onCategoryChange("All");

    onPriceRangeChange([safeMinPrice, safeMaxPrice]);

    onMinRatingChange(0);
    onOnlyAvailableChange(false);
    onSortChange("popular");

    setShowAllCategories(true);
  };

  // ------------------------------------
  // Category display
  // ------------------------------------

  const visibleCategories = showAllCategories
    ? safeCategories
    : safeCategories.slice(0, 5);

  // ------------------------------------
  // Layout
  // ------------------------------------

  return (
    <Box
      sx={{
        width: "100%",
        height: "100%",

        flex: 1,

        minWidth: 0,
        minHeight: 0,

        boxSizing: "border-box",

        display: "flex",
        flexDirection: "column",

        overflow: "hidden",

        p: {
          xs: 1.5,
          sm: 2,
        },
      }}
    >
      {/* Filter heading */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",

          mb: 2,

          flexShrink: 0,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              fontSize: 18,
              fontWeight: 800,
              letterSpacing: -0.5,
            }}
          >
            Filters
          </Typography>

          <Typography
            sx={{
              mt: 0.25,
              fontSize: 11,
              color: "text.secondary",
            }}
          >
            Find something delicious
          </Typography>
        </Box>

        <Box
          sx={{
            width: 36,
            height: 36,

            flexShrink: 0,

            display: "grid",
            placeItems: "center",

            borderRadius: 2,

            backgroundColor: "action.hover",
            color: "primary.main",
          }}
        >
          <SlidersHorizontal size={17} />
        </Box>
      </Box>

      {/* Search */}
      <TextField
        fullWidth
        size="small"
        placeholder="Search menu..."
        value={safeSearch}
        onChange={(event) => onSearchChange(event.target.value)}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Search size={16} />
              </InputAdornment>
            ),

            endAdornment: safeSearch ? (
              <InputAdornment position="end">
                <IconButton
                  size="small"
                  onClick={() => onSearchChange("")}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </IconButton>
              </InputAdornment>
            ) : null,
          },
        }}
        sx={{
          mb: 1.5,

          flexShrink: 0,

          "& .MuiOutlinedInput-root": {
            height: 42,
            borderRadius: 2,

            backgroundColor: "action.hover",

            fontSize: 12,

            "& fieldset": {
              borderColor: "transparent",
            },

            "&:hover fieldset": {
              borderColor: "divider",
            },

            "&.Mui-focused fieldset": {
              borderColor: "primary.main",
            },
          },
        }}
      />

      {/* Scrollable filter sections */}
      <Box
        sx={{
          flex: 1,

          width: "100%",

          minWidth: 0,
          minHeight: 0,

          overflowY: "auto",
          overflowX: "hidden",

          overscrollBehavior: "contain",

          // Hide scrollbar while preserving scrolling.
          scrollbarWidth: "none",

          "&::-webkit-scrollbar": {
            display: "none",
            width: 0,
          },
        }}
      >
        {/* Categories - open by default */}
        <FilterSection title="Categories" defaultOpen>
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: 0.5,
            }}
          >
            {visibleCategories.map((category) => {
              const selected = safeSelectedCategory === category;

              return (
                <ButtonBase
                  key={category}
                  disableRipple
                  onClick={() => onCategoryChange(category)}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-start",

                    width: "100%",
                    minHeight: 36,

                    px: 0,
                    borderRadius: 0,

                    textAlign: "left",

                    fontSize: 12,
                    fontWeight: selected ? 700 : 500,

                    color: selected ? "primary.main" : "text.secondary",

                    backgroundColor: "transparent",

                    "&:hover": {
                      backgroundColor: "transparent",
                      color: selected ? "primary.main" : "text.primary",
                    },

                    "&:active": {
                      backgroundColor: "transparent",
                    },
                  }}
                >
                  <Radio
                    checked={selected}
                    size="small"
                    tabIndex={-1}
                    sx={{
                      p: 0,
                      mr: 1,

                      color: "text.disabled",

                      "&.Mui-checked": {
                        color: "primary.main",
                      },
                    }}
                  />

                  <Box
                    component="span"
                    sx={{
                      textAlign: "left",
                      minWidth: 0,
                      overflowWrap: "anywhere",
                    }}
                  >
                    {category}
                  </Box>
                </ButtonBase>
              );
            })}
          </Box>

          {safeCategories.length > 5 && (
            <Button
              onClick={() => setShowAllCategories((previous) => !previous)}
              size="small"
              sx={{
                mt: 1,
                px: 0,

                fontSize: 11,
                fontWeight: 700,

                textTransform: "none",

                justifyContent: "flex-start",

                "&:hover": {
                  backgroundColor: "transparent",
                },
              }}
            >
              {showAllCategories ? "Show less" : "Show more categories"}
            </Button>
          )}
        </FilterSection>

        <Divider />

        {/* Price range - closed by default */}
        <FilterSection title="Price range" defaultOpen>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
            }}
          >
            <TextField
              fullWidth
              size="small"
              type="number"
              label="Min"
              value={safePriceRange[0]}
              onChange={handleMinPriceChange}
              slotProps={{
                htmlInput: {
                  min: safeMinPrice,
                  max: safeMaxPrice,
                },
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  height: 42,
                  borderRadius: 2,
                  fontSize: 12,
                },

                "& .MuiInputLabel-root": {
                  fontSize: 12,
                },
              }}
            />

            <Typography
              sx={{
                color: "text.secondary",
                fontSize: 12,
                flexShrink: 0,
              }}
            >
              to
            </Typography>

            <TextField
              fullWidth
              size="small"
              type="number"
              label="Max"
              value={safePriceRange[1]}
              onChange={handleMaxPriceChange}
              slotProps={{
                htmlInput: {
                  min: safeMinPrice,
                  max: safeMaxPrice,
                },
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  height: 42,
                  borderRadius: 2,
                  fontSize: 12,
                },

                "& .MuiInputLabel-root": {
                  fontSize: 12,
                },
              }}
            />
          </Box>

          <Typography
            sx={{
              mt: 1,
              fontSize: 10,
              color: "text.secondary",
            }}
          >
            Available range: {formatPrice(safeMinPrice)} -{" "}
            {formatPrice(safeMaxPrice)}
          </Typography>
        </FilterSection>

        <Divider />

        {/* Customer rating - closed by default */}
        <FilterSection title="Customer rating" defaultOpen>
          <RadioGroup
            value={String(safeMinRating)}
            onChange={(event) => onMinRatingChange(Number(event.target.value))}
          >
            {[4, 3, 2, 1, 0].map((rating) => (
              <FormControlLabel
                key={rating}
                value={String(rating)}
                control={
                  <Radio
                    size="small"
                    sx={{
                      color: "text.disabled",

                      "&.Mui-checked": {
                        color: "primary.main",
                      },
                    }}
                  />
                }
                label={
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 0.75,
                    }}
                  >
                    {rating === 0 ? (
                      <Typography
                        sx={{
                          fontSize: 12,
                          color: "text.secondary",
                        }}
                      >
                        All ratings
                      </Typography>
                    ) : (
                      <>
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 0.25,
                            color: "#F5A623",
                          }}
                        >
                          {Array.from({ length: 5 }, (_, index) => (
                            <Star
                              key={index}
                              size={13}
                              fill={index < rating ? "currentColor" : "none"}
                              strokeWidth={1.8}
                            />
                          ))}
                        </Box>

                        <Typography
                          sx={{
                            fontSize: 11,
                            color: "text.secondary",
                          }}
                        >
                          {rating}+ stars
                        </Typography>
                      </>
                    )}
                  </Box>
                }
                sx={{
                  m: 0,
                  minHeight: 34,

                  "& .MuiFormControlLabel-label": {
                    flex: 1,
                  },
                }}
              />
            ))}
          </RadioGroup>
        </FilterSection>

        <Divider />

        {/* Availability - closed by default */}
        <FilterSection title="Availability" defaultOpen>
          <FormControlLabel
            control={
              <Checkbox
                checked={safeOnlyAvailable}
                onChange={(event) =>
                  onOnlyAvailableChange(event.target.checked)
                }
                size="small"
                sx={{
                  color: "text.disabled",

                  "&.Mui-checked": {
                    color: "primary.main",
                  },
                }}
              />
            }
            label={
              <Typography
                sx={{
                  fontSize: 12,
                  color: "text.secondary",
                }}
              >
                Available items only
              </Typography>
            }
            sx={{
              m: 0,
            }}
          />
        </FilterSection>

        <Divider />

        {/* Sort by - closed by default, options always visible when opened */}
        <FilterSection title="Sort by" defaultOpen>
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: 0.5,
            }}
          >
            {SORT_OPTIONS.map((option) => {
              const selected = safeSortBy === option.value;

              return (
                <ButtonBase
                  key={option.value}
                  disableRipple
                  onClick={() => onSortChange(option.value)}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-start",

                    width: "100%",
                    minHeight: 36,

                    px: 0,
                    borderRadius: 0,

                    textAlign: "left",

                    fontSize: 12,
                    fontWeight: selected ? 700 : 500,

                    color: selected ? "primary.main" : "text.secondary",

                    backgroundColor: "transparent",

                    "&:hover": {
                      backgroundColor: "transparent",
                      color: selected ? "primary.main" : "text.primary",
                    },

                    "&:active": {
                      backgroundColor: "transparent",
                    },
                  }}
                >
                  <Radio
                    checked={selected}
                    size="small"
                    tabIndex={-1}
                    sx={{
                      p: 0,
                      mr: 1,

                      color: "text.disabled",

                      "&.Mui-checked": {
                        color: "primary.main",
                      },
                    }}
                  />

                  <Box
                    component="span"
                    sx={{
                      textAlign: "left",
                    }}
                  >
                    {option.label}
                  </Box>
                </ButtonBase>
              );
            })}
          </Box>
        </FilterSection>
      </Box>

      {/* Reset filters - fixed at bottom */}
      <Box
        sx={{
          pt: 1.5,
          mt: 1,

          borderTop: "1px solid",
          borderColor: "divider",

          flexShrink: 0,
        }}
      >
        <Button
          fullWidth
          variant="outlined"
          onClick={clearFilters}
          disabled={!hasFilters}
          sx={{
            height: 40,

            borderRadius: 2,

            fontSize: 12,
            fontWeight: 700,

            textTransform: "none",
          }}
        >
          Reset filters
        </Button>
      </Box>
    </Box>
  );
}
