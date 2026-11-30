const express = require("express");
const cors = require("cors");
const fs = require("fs").promises; // Using promises for better async handling
const path = require("path");

const app = express();

// Middleware
app.use(cors({
    origin: [
        "http://localhost:3000",
        "http://127.0.0.1:5500",
        "http://127.0.0.1:5501",
        "http://127.0.0.1:5502",
        "http://127.0.0.1:5503",
        "http://localhost:5500",
        "http://localhost:5501",
        "http://localhost:5502",
        "http://localhost:5503"
    ],
    credentials: true
}));

app.use(express.json()); // Parse JSON bodies

// Security middleware
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    next();
});

// Constants
const PRODUCTS_FILE = path.join(__dirname, "products.json");
const PORT = process.env.PORT || 5000;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes cache

// Cache for products
let productsCache = {
    data: null,
    timestamp: 0
};

// Helper function to read products with caching
async function getProducts() {
    const now = Date.now();
    
    // Return cached data if still valid
    if (productsCache.data && (now - productsCache.timestamp) < CACHE_DURATION) {
        return productsCache.data;
    }

    try {
        const data = await fs.readFile(PRODUCTS_FILE, "utf8");
        const products = JSON.parse(data);
        
        // Update cache
        productsCache = {
            data: products,
            timestamp: now
        };
        
        return products;
    } catch (error) {
        throw new Error(`Failed to read products: ${error.message}`);
    }
}

// Routes
app.get("/products", async (req, res) => {
    try {
        const products = await getProducts();
        
        // Optional query parameters for filtering
        const { category, limit, search } = req.query;
        let filteredProducts = [...products];

        // Filter by category
        if (category) {
            filteredProducts = filteredProducts.filter(product => 
                product.category?.toLowerCase().includes(category.toLowerCase())
            );
        }

        // Search in title and description
        if (search) {
            const searchTerm = search.toLowerCase();
            filteredProducts = filteredProducts.filter(product =>
                product.title?.toLowerCase().includes(searchTerm) ||
                product.description?.toLowerCase().includes(searchTerm)
            );
        }

        // Limit results
        if (limit && !isNaN(limit)) {
            filteredProducts = filteredProducts.slice(0, parseInt(limit));
        }

        res.json({
            success: true,
            count: filteredProducts.length,
            products: filteredProducts
        });
    } catch (error) {
        console.error("Error in /products endpoint:", error);
        res.status(500).json({
            success: false,
            error: "Unable to fetch products",
            message: error.message
        });
    }
});

// Get single product by ID
app.get("/products/:id", async (req, res) => {
    try {
        const products = await getProducts();
        const product = products.find(p => p.id == req.params.id); // Use == to handle string vs number IDs
        
        if (!product) {
            return res.status(404).json({
                success: false,
                error: "Product not found"
            });
        }

        res.json({
            success: true,
            product
        });
    } catch (error) {
        console.error("Error in /products/:id endpoint:", error);
        res.status(500).json({
            success: false,
            error: "Unable to fetch product",
            message: error.message
        });
    }
});

// Get all categories
app.get("/categories", async (req, res) => {
    try {
        const products = await getProducts();
        const categories = [...new Set(products.map(p => p.category).filter(Boolean))];
        
        res.json({
            success: true,
            categories
        });
    } catch (error) {
        console.error("Error in /categories endpoint:", error);
        res.status(500).json({
            success: false,
            error: "Unable to fetch categories",
            message: error.message
        });
    }
});

// Health check endpoint
app.get("/health", (req, res) => {
    res.json({
        success: true,
        message: "Server is running",
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// 404 handler for undefined routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: "Route not found"
    });
});


// Global error handler
app.use((error, req, res, next) => {
    console.error("Unhandled error:", error);
    res.status(500).json({
        success: false,
        error: "Internal server error"
    });
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down gracefully');
    process.exit(0);
});

// Start server
app.listen(PORT, () => {
    console.log(`✅ Server is running on port ${PORT}`);
    console.log(`📊 Endpoints available:`);
    console.log(`   GET /products - Fetch all products`);
    console.log(`   GET /products/:id - Fetch single product`);
    console.log(`   GET /categories - Fetch all categories`);
    console.log(`   GET /health - Health check`);
});

module.exports = app; // For testing purposes