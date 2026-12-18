// Assignment 4 - Node.js, Express.js and MySQL
//
// Before running this file, install the required packages:
// npm install express mysql2
//
// Then run:
// node Assignment_Solutions.js
//
// Note: Change the MySQL password below if your MySQL root user has a password.

// =================================
// Problem_1
// =================================

// Create a MySQL connection pool using mysql2/promise.
// Create the database and the Products, Suppliers and Sales tables.

const express = require('express');
const mysql = require('mysql2/promise');

const app = express();
app.use(express.json());

let pool;

async function createDatabaseAndTables() {
    // Connect to MySQL first without selecting a database.
    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: ''
    });

    // Create the database if it does not exist.
    await connection.query('CREATE DATABASE IF NOT EXISTS retail_store');
    await connection.end();

    // Create the connection pool for the retail_store database.
    pool = mysql.createPool({
        host: 'localhost',
        user: 'root',
        password: '',
        database: 'retail_store',
        waitForConnections: true,
        connectionLimit: 10
    });

    // Suppliers is created first because Products references it.
    await pool.query(`
        CREATE TABLE IF NOT EXISTS Suppliers (
            SupplierID INT AUTO_INCREMENT PRIMARY KEY,
            SupplierName TEXT,
            ContactNumber TEXT
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS Products (
            ProductID INT AUTO_INCREMENT PRIMARY KEY,
            ProductName TEXT,
            Price DECIMAL(10, 2),
            StockQuantity INT,
            SupplierID INT,
            FOREIGN KEY (SupplierID) REFERENCES Suppliers(SupplierID)
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS Sales (
            SaleID INT AUTO_INCREMENT PRIMARY KEY,
            ProductID INT,
            QuantitySold INT,
            SaleDate DATE,
            FOREIGN KEY (ProductID) REFERENCES Products(ProductID)
        )
    `);
}

// =================================
// Problem_2
// =================================

// CRUD operations for the Products table.

// Create a product: POST /products
app.post('/products', async (req, res) => {
    try {
        const { ProductName, Price, StockQuantity, SupplierID } = req.body;

        const [result] = await pool.query(
            'INSERT INTO Products (ProductName, Price, StockQuantity, SupplierID) VALUES (?, ?, ?, ?)',
            [ProductName, Price, StockQuantity, SupplierID]
        );

        res.status(201).json({
            message: 'Product created successfully',
            ProductID: result.insertId
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Retrieve all products: GET /products
app.get('/products', async (req, res) => {
    try {
        const [products] = await pool.query('SELECT * FROM Products');
        res.json(products);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Retrieve a product by ID: GET /products/:id
app.get('/products/:id', async (req, res) => {
    try {
        const [products] = await pool.query(
            'SELECT * FROM Products WHERE ProductID = ?',
            [req.params.id]
        );

        if (products.length === 0) {
            return res.status(404).json({ message: 'Product not found' });
        }

        res.json(products[0]);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Update a product: PUT /products/:id
app.put('/products/:id', async (req, res) => {
    try {
        const { ProductName, Price, StockQuantity, SupplierID } = req.body;

        const [result] = await pool.query(
            `UPDATE Products
             SET ProductName = ?, Price = ?, StockQuantity = ?, SupplierID = ?
             WHERE ProductID = ?`,
            [ProductName, Price, StockQuantity, SupplierID, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Product not found' });
        }

        res.json({ message: 'Product updated successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Delete a product: DELETE /products/:id
app.delete('/products/:id', async (req, res) => {
    try {
        const [result] = await pool.query(
            'DELETE FROM Products WHERE ProductID = ?',
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Product not found' });
        }

        res.json({ message: 'Product deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// =================================
// Problem_3
// =================================

// CRUD operations for the Suppliers table.

// Create a supplier: POST /suppliers
app.post('/suppliers', async (req, res) => {
    try {
        const { SupplierName, ContactNumber } = req.body;

        const [result] = await pool.query(
            'INSERT INTO Suppliers (SupplierName, ContactNumber) VALUES (?, ?)',
            [SupplierName, ContactNumber]
        );

        res.status(201).json({
            message: 'Supplier created successfully',
            SupplierID: result.insertId
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Retrieve all suppliers: GET /suppliers
app.get('/suppliers', async (req, res) => {
    try {
        const [suppliers] = await pool.query('SELECT * FROM Suppliers');
        res.json(suppliers);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Update supplier information: PUT /suppliers/:id
app.put('/suppliers/:id', async (req, res) => {
    try {
        const { SupplierName, ContactNumber } = req.body;

        const [result] = await pool.query(
            'UPDATE Suppliers SET SupplierName = ?, ContactNumber = ? WHERE SupplierID = ?',
            [SupplierName, ContactNumber, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Supplier not found' });
        }

        res.json({ message: 'Supplier updated successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Delete a supplier: DELETE /suppliers/:id
app.delete('/suppliers/:id', async (req, res) => {
    try {
        const [result] = await pool.query(
            'DELETE FROM Suppliers WHERE SupplierID = ?',
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Supplier not found' });
        }

        res.json({ message: 'Supplier deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// =================================
// Problem_4
// =================================

// Endpoints to manage Sales.

// Record a sale: POST /sales
app.post('/sales', async (req, res) => {
    try {
        const { ProductID, QuantitySold, SaleDate } = req.body;

        const [result] = await pool.query(
            'INSERT INTO Sales (ProductID, QuantitySold, SaleDate) VALUES (?, ?, ?)',
            [ProductID, QuantitySold, SaleDate]
        );

        res.status(201).json({
            message: 'Sale recorded successfully',
            SaleID: result.insertId
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Retrieve all sales: GET /sales
app.get('/sales', async (req, res) => {
    try {
        const [sales] = await pool.query('SELECT * FROM Sales');
        res.json(sales);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Retrieve sales for a specific product: GET /sales/product/:productId
app.get('/sales/product/:productId', async (req, res) => {
    try {
        const [sales] = await pool.query(
            'SELECT * FROM Sales WHERE ProductID = ?',
            [req.params.productId]
        );

        res.json(sales);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// =================================
// Problem_5
// =================================

// Database modifications using ALTER TABLE.

// Add a Category column to Products: POST /database/add-category
app.post('/database/add-category', async (req, res) => {
    try {
        await pool.query('ALTER TABLE Products ADD COLUMN Category VARCHAR(100)');
        res.json({ message: 'Category column added successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Remove the Category column from Products: POST /database/remove-category
app.post('/database/remove-category', async (req, res) => {
    try {
        await pool.query('ALTER TABLE Products DROP COLUMN Category');
        res.json({ message: 'Category column removed successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Change ContactNumber to VARCHAR(15): POST /database/change-contact-number
app.post('/database/change-contact-number', async (req, res) => {
    try {
        await pool.query('ALTER TABLE Suppliers MODIFY ContactNumber VARCHAR(15)');
        res.json({ message: 'ContactNumber changed to VARCHAR(15) successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Add a NOT NULL constraint to ProductName: POST /database/add-not-null-product-name
app.post('/database/add-not-null-product-name', async (req, res) => {
    try {
        await pool.query('ALTER TABLE Products MODIFY ProductName TEXT NOT NULL');
        res.json({ message: 'NOT NULL constraint added to ProductName successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// =================================
// Problem_6
// =================================

// Insert the required supplier, products and sale: POST /insert-sample-data
app.post('/insert-sample-data', async (req, res) => {
    try {
        // Part A: Add the supplier FreshFoods.
        const [supplierResult] = await pool.query(
            'INSERT INTO Suppliers (SupplierName, ContactNumber) VALUES (?, ?)',
            ['FreshFoods', '01001234567']
        );
        const supplierId = supplierResult.insertId;

        // Part B: Insert Milk, Bread and Eggs from FreshFoods.
        const [milkResult] = await pool.query(
            'INSERT INTO Products (ProductName, Price, StockQuantity, SupplierID) VALUES (?, ?, ?, ?)',
            ['Milk', 15.00, 50, supplierId]
        );

        await pool.query(
            'INSERT INTO Products (ProductName, Price, StockQuantity, SupplierID) VALUES (?, ?, ?, ?)',
            ['Bread', 10.00, 30, supplierId]
        );

        await pool.query(
            'INSERT INTO Products (ProductName, Price, StockQuantity, SupplierID) VALUES (?, ?, ?, ?)',
            ['Eggs', 20.00, 40, supplierId]
        );

        // Part C: Add the sale of 2 units of Milk on 2025-05-20.
        await pool.query(
            'INSERT INTO Sales (ProductID, QuantitySold, SaleDate) VALUES (?, ?, ?)',
            [milkResult.insertId, 2, '2025-05-20']
        );

        res.status(201).json({ message: 'Sample data inserted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// =================================
// Problem_7
// =================================

// Update the price of Bread to 25.00: PUT /products/bread/price
app.put('/products/bread/price', async (req, res) => {
    try {
        const [result] = await pool.query(
            'UPDATE Products SET Price = ? WHERE ProductName = ?',
            [25.00, 'Bread']
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Bread not found' });
        }

        res.json({ message: 'Bread price updated to 25.00 successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// =================================
// Problem_8
// =================================

// Delete the product Eggs: DELETE /products/name/eggs
app.delete('/products/name/eggs', async (req, res) => {
    try {
        const [result] = await pool.query(
            'DELETE FROM Products WHERE ProductName = ?',
            ['Eggs']
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Eggs not found' });
        }

        res.json({ message: 'Eggs deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// =================================
// Problem_9
// =================================

// Retrieve the total quantity sold for each product:
// GET /reports/total-quantity-sold
app.get('/reports/total-quantity-sold', async (req, res) => {
    try {
        const [products] = await pool.query(`
            SELECT
                Products.ProductID,
                Products.ProductName,
                COALESCE(SUM(Sales.QuantitySold), 0) AS TotalQuantitySold
            FROM Products
            LEFT JOIN Sales ON Products.ProductID = Sales.ProductID
            GROUP BY Products.ProductID, Products.ProductName
        `);

        res.json(products);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// =================================
// Problem_10
// =================================

// Retrieve the product with the highest stock quantity:
// GET /reports/highest-stock-product
app.get('/reports/highest-stock-product', async (req, res) => {
    try {
        const [products] = await pool.query(
            'SELECT * FROM Products ORDER BY StockQuantity DESC LIMIT 1'
        );

        if (products.length === 0) {
            return res.status(404).json({ message: 'No products found' });
        }

        res.json(products[0]);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// =================================
// Problem_11
// =================================

// Retrieve suppliers whose names start with 'F':
// GET /reports/suppliers-starting-with-f
app.get('/reports/suppliers-starting-with-f', async (req, res) => {
    try {
        const [suppliers] = await pool.query(
            "SELECT * FROM Suppliers WHERE SupplierName LIKE 'F%'"
        );

        res.json(suppliers);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// =================================
// Problem_12
// =================================

// Retrieve all products that have never been sold:
// GET /reports/never-sold-products
app.get('/reports/never-sold-products', async (req, res) => {
    try {
        const [products] = await pool.query(`
            SELECT Products.*
            FROM Products
            LEFT JOIN Sales ON Products.ProductID = Sales.ProductID
            WHERE Sales.SaleID IS NULL
        `);

        res.json(products);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// =================================
// Problem_13
// =================================

// Retrieve all sales with the product name, quantity sold and sale date:
// GET /reports/sales-with-product-name
app.get('/reports/sales-with-product-name', async (req, res) => {
    try {
        const [sales] = await pool.query(`
            SELECT
                Products.ProductName,
                Sales.QuantitySold,
                Sales.SaleDate
            FROM Sales
            JOIN Products ON Sales.ProductID = Products.ProductID
        `);

        res.json(sales);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// =================================
// Problem_14
// =================================

// Create the MySQL user store_manager and grant SELECT, INSERT and UPDATE
// on all tables in retail_store: POST /admin/create-store-manager
app.post('/admin/create-store-manager', async (req, res) => {
    try {
        await pool.query(
            "CREATE USER IF NOT EXISTS 'store_manager'@'localhost' IDENTIFIED BY 'StoreManager123'"
        );

        await pool.query(
            "GRANT SELECT, INSERT, UPDATE ON retail_store.* TO 'store_manager'@'localhost'"
        );

        res.json({ message: 'User store_manager created and permissions granted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// =================================
// Problem_15
// =================================

// Revoke the UPDATE permission from store_manager:
// POST /admin/revoke-update-from-store-manager
app.post('/admin/revoke-update-from-store-manager', async (req, res) => {
    try {
        await pool.query(
            "REVOKE UPDATE ON retail_store.* FROM 'store_manager'@'localhost'"
        );

        res.json({ message: 'UPDATE permission revoked from store_manager successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// =================================
// Problem_16
// =================================

// Grant DELETE permission to store_manager only on the Sales table:
// POST /admin/grant-delete-on-sales
app.post('/admin/grant-delete-on-sales', async (req, res) => {
    try {
        await pool.query(
            "GRANT DELETE ON retail_store.Sales TO 'store_manager'@'localhost'"
        );

        res.json({ message: 'DELETE permission granted on Sales table successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// =================================
// Problem_17
// =================================

// Bonus: Customer Who Visited but Did Not Make Any Transactions (LeetCode)
// Copy this SQL query into bonus.txt if your submission folder requires it.
const bonusQuery = `
SELECT
    Visits.customer_id,
    COUNT(*) AS count_no_trans
FROM Visits
LEFT JOIN Transactions
    ON Visits.visit_id = Transactions.visit_id
WHERE Transactions.visit_id IS NULL
GROUP BY Visits.customer_id;
`;

// =================================
// Start the Server
// =================================

// Create the database and tables first, then start the server.
createDatabaseAndTables()
    .then(() => {
        app.listen(3000, () => {
            console.log('Server is running on http://localhost:3000');
        });
    })
    .catch((error) => {
        console.log('Error creating the database or tables:', error.message);
    });
