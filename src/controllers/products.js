import asyncHandler from "express-async-handler";
import Product from "../model/product.js";

export const GetProducts = asyncHandler(async (req, res) => {
  const {
    category,
    minPrice,
    maxPrice,
    badge,
    search,
    sortBy,
  } = req.query;

  // Only products with available stock
  const query = {
    stock: { $gt: 0 },
  };

  // Category Filter
  if (category && category.toLowerCase() !== "all") {
    query.category = category;
  }

  // Price Filter
  if (minPrice || maxPrice) {
    const min = minPrice ? Number(minPrice) : 0;
    const max = maxPrice ? Number(maxPrice) : Infinity;

    query.$or = [
      {
        price: {
          $gte: min,
          $lte: max,
        },
      },
      {
        units: {
          $elemMatch: {
            price: {
              $gte: min,
              $lte: max,
            },
          },
        },
      },
    ];
  }

  // Badge Filter
  if (badge && badge.toLowerCase() !== "all") {
    query.badge = badge;
  }

  // Search
  if (search) {
    query.$and = [
      {
        $or: [
          {
            name: {
              $regex: search,
              $options: "i",
            },
          },
          {
            description: {
              $regex: search,
              $options: "i",
            },
          },
        ],
      },
    ];
  }

  // Sort
  let sort = {};

  switch (sortBy) {
    case "priceAsc":
      sort = { price: 1 };
      break;

    case "priceDesc":
      sort = { price: -1 };
      break;

    case "latest":
      sort = { createdAt: -1 };
      break;

    case "oldest":
      sort = { createdAt: 1 };
      break;

    case "popularity":
      sort = { rating: -1 };
      break;

    default:
      sort = { createdAt: -1 };
  }

  // Get ALL matching products
  const products = await Product.find(query)
    .populate("category", "name")
    .sort(sort);

  // Response
  res.status(200).json({
    success: true,
    totalProducts: products.length,
    count: products.length,
    products,
  });
});