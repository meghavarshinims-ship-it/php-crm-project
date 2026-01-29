# 🛍️ Shopify Integration - Complete Usage Guide

## 📋 Table of Contents
1. [Initial Setup](#initial-setup)
2. [Products Management](#products-management)
3. [Customers Management](#customers-management)
4. [Orders & Payments](#orders--payments)
5. [Transactions & Refunds](#transactions--refunds)
6. [Complete API Reference](#complete-api-reference)

---

## 🚀 Initial Setup

### Step 1: Configure Shopify Credentials

Add these to your `.env` file:
```env
SHOPIFY_API_KEY="your_client_id_here"
SHOPIFY_API_SECRET="your_client_secret_here"
SHOPIFY_REDIRECT_URI="http://localhost/crm/backend/public/api/v1/shopify/callback"
```

### Step 2: Install the App to Your Shopify Store

**URL:** `http://localhost/crm/backend/public/api/v1/shopify/install?shop=yourstore.myshopify.com`

Replace `yourstore` with your actual Shopify store name.

**What happens:**
1. You'll be redirected to Shopify
2. Click "Install app"
3. Shopify redirects back to your CRM
4. Access token is automatically saved to database

### Step 3: Verify Installation

**Request:**
```
GET http://localhost/crm/backend/public/api/v1/shopify?tenant=hexagondev
```

**Response:**
```json
{
    "success": true,
    "data": [
        {
            "id": 1,
            "shop_domain": "yourstore.myshopify.com",
            "access_token": "shpat_...",
            "is_active": true
        }
    ]
}
```

---

## 📦 Products Management

### 1. Get All Products

**Request:**
```
GET http://localhost/crm/backend/public/api/v1/shopify/1/products?tenant=hexagondev
```

**Response:**
```json
{
    "success": true,
    "data": [
        {
            "id": 8234567890,
            "title": "Premium T-Shirt",
            "vendor": "My Store",
            "product_type": "Apparel",
            "status": "active",
            "variants": [...]
        }
    ]
}
```

### 2. Create a Product

**Request:**
```
POST http://localhost/crm/backend/public/api/v1/shopify/1/products?tenant=hexagondev
```

**Body:**
```json
{
    "title": "Premium Cotton T-Shirt",
    "description": "<p>High quality 100% cotton t-shirt</p>",
    "vendor": "My Brand",
    "product_type": "Apparel",
    "status": "active",
    "price": "29.99",
    "sku": "TSHIRT-PREMIUM-001",
    "inventory_quantity": 100
}
```

**Response:**
```json
{
    "success": true,
    "message": "Product created in Shopify successfully",
    "data": {
        "id": 8234567890,
        "title": "Premium Cotton T-Shirt",
        "variants": [
            {
                "id": 45678901234,
                "price": "29.99",
                "sku": "TSHIRT-PREMIUM-001"
            }
        ]
    }
}
```

---

## 👥 Customers Management

### 1. Get All Customers

**Request:**
```
GET http://localhost/crm/backend/public/api/v1/shopify/1/customers?tenant=hexagondev
```

**Response:**
```json
{
    "success": true,
    "data": [
        {
            "id": 8786512052384,
            "email": "customer@example.com",
            "first_name": "John",
            "last_name": "Doe",
            "orders_count": 5,
            "total_spent": "299.95"
        }
    ]
}
```

### 2. Add a Customer

**Request:**
```
POST http://localhost/crm/backend/public/api/v1/shopify/1/customers?tenant=hexagondev
```

**Body (Manual Entry):**
```json
{
    "first_name": "Jane",
    "last_name": "Smith",
    "email": "jane.smith@example.com",
    "phone": "+1234567890"
}
```

**Body (Sync from CRM Contact):**
```json
{
    "contact_id": 123
}
```

**Response:**
```json
{
    "success": true,
    "message": "Customer created in Shopify successfully",
    "data": {
        "id": 8786512052385,
        "email": "jane.smith@example.com",
        "first_name": "Jane",
        "last_name": "Smith"
    }
}
```

---

## 🛒 Orders & Payments

### 1. Get All Orders

**Request:**
```
GET http://localhost/crm/backend/public/api/v1/shopify/1/orders?tenant=hexagondev
```

**Response:**
```json
{
    "success": true,
    "data": [
        {
            "id": 5678901234,
            "order_number": 1001,
            "email": "customer@example.com",
            "financial_status": "paid",
            "fulfillment_status": "unfulfilled",
            "total_price": "59.98",
            "line_items": [...]
        }
    ]
}
```

### 2. Create a PENDING Order

**Request:**
```
POST http://localhost/crm/backend/public/api/v1/shopify/1/orders?tenant=hexagondev
```

**Body:**
```json
{
    "line_items": [
        {
            "title": "Premium T-Shirt",
            "price": "29.99",
            "quantity": 2
        }
    ],
    "customer": {
        "email": "customer@example.com",
        "first_name": "John",
        "last_name": "Doe"
    },
    "financial_status": "pending",
    "billing_address": {
        "first_name": "John",
        "last_name": "Doe",
        "address1": "123 Main St",
        "city": "New York",
        "province": "NY",
        "country": "United States",
        "zip": "10001"
    }
}
```

### 3. Create a PAID Order (Most Common)

**Request:**
```
POST http://localhost/crm/backend/public/api/v1/shopify/1/orders?tenant=hexagondev
```

**Body:**
```json
{
    "line_items": [
        {
            "title": "Premium T-Shirt",
            "price": "29.99",
            "quantity": 2
        }
    ],
    "customer": {
        "email": "customer@example.com",
        "first_name": "John",
        "last_name": "Doe"
    },
    "financial_status": "paid",
    "transactions": [
        {
            "kind": "sale",
            "status": "success",
            "amount": "59.98",
            "currency": "USD",
            "gateway": "manual"
        }
    ],
    "billing_address": {
        "first_name": "John",
        "last_name": "Doe",
        "address1": "123 Main St",
        "city": "New York",
        "province": "NY",
        "country": "United States",
        "zip": "10001"
    },
    "shipping_address": {
        "first_name": "John",
        "last_name": "Doe",
        "address1": "123 Main St",
        "city": "New York",
        "province": "NY",
        "country": "United States",
        "zip": "10001"
    }
}
```

**Response:**
```json
{
    "success": true,
    "message": "Order created in Shopify successfully",
    "data": {
        "id": 5678901235,
        "order_number": 1002,
        "financial_status": "paid",
        "total_price": "59.98"
    }
}
```

---

## 💳 Transactions & Refunds

### 1. Get Transactions for an Order

**Request:**
```
GET http://localhost/crm/backend/public/api/v1/shopify/1/orders/5678901234/transactions?tenant=hexagondev
```

**Response:**
```json
{
    "success": true,
    "data": [
        {
            "id": 1234567890,
            "kind": "sale",
            "status": "success",
            "amount": "59.98",
            "gateway": "manual",
            "created_at": "2026-01-28T10:00:00Z"
        }
    ]
}
```

### 2. Add Payment to Existing Order

**Request:**
```
POST http://localhost/crm/backend/public/api/v1/shopify/1/orders/5678901234/transactions?tenant=hexagondev
```

**Body:**
```json
{
    "kind": "sale",
    "amount": "59.98",
    "currency": "USD",
    "gateway": "manual",
    "source": "external"
}
```

### 3. Capture Pre-Authorized Payment

**Request:**
```
POST http://localhost/crm/backend/public/api/v1/shopify/1/orders/5678901234/capture?tenant=hexagondev
```

**Body:**
```json
{
    "amount": "59.98"
}
```

### 4. Refund a Payment

**Request:**
```
POST http://localhost/crm/backend/public/api/v1/shopify/1/orders/5678901234/refund?tenant=hexagondev
```

**Body (Simple Refund):**
```json
{
    "amount": "29.99",
    "currency": "USD",
    "gateway": "manual",
    "note": "Customer requested refund",
    "notify": true
}
```

**Body (Full Refund with Items):**
```json
{
    "amount": "59.98",
    "currency": "USD",
    "notify": true,
    "note": "Defective product - full refund",
    "refund_line_items": [
        {
            "line_item_id": 123456789,
            "quantity": 2,
            "restock_type": "return"
        }
    ],
    "shipping": {
        "full_refund": true
    }
}
```

**Response:**
```json
{
    "success": true,
    "message": "Refund processed successfully",
    "data": {
        "id": 9876543210,
        "order_id": 5678901234,
        "created_at": "2026-01-28T11:00:00Z",
        "transactions": [...]
    }
}
```

---

## 📚 Complete API Reference

### Authentication
All routes (except install/callback) require:
- **Header:** `Authorization: Bearer {your_token}`
- **Query Parameter:** `tenant=hexagondev`

### Base URL
```
http://localhost/crm/backend/public/api/v1
```

### Endpoints Summary

| Feature | Method | Endpoint |
|---------|--------|----------|
| **OAuth** |
| Install App | GET | `/shopify/install?shop=store.myshopify.com` |
| OAuth Callback | GET | `/shopify/callback` |
| **Shops** |
| List Shops | GET | `/shopify?tenant=hexagondev` |
| View Shop | GET | `/shopify/{id}?tenant=hexagondev` |
| Delete Shop | DELETE | `/shopify/{id}?tenant=hexagondev` |
| **Customers** |
| Get Customers | GET | `/shopify/{id}/customers?tenant=hexagondev` |
| Add Customer | POST | `/shopify/{id}/customers?tenant=hexagondev` |
| **Products** |
| Get Products | GET | `/shopify/{id}/products?tenant=hexagondev` |
| Add Product | POST | `/shopify/{id}/products?tenant=hexagondev` |
| **Orders** |
| Get Orders | GET | `/shopify/{id}/orders?tenant=hexagondev` |
| Create Order | POST | `/shopify/{id}/orders?tenant=hexagondev` |
| **Payments** |
| Get Transactions | GET | `/shopify/{id}/orders/{orderId}/transactions?tenant=hexagondev` |
| Create Transaction | POST | `/shopify/{id}/orders/{orderId}/transactions?tenant=hexagondev` |
| Capture Payment | POST | `/shopify/{id}/orders/{orderId}/capture?tenant=hexagondev` |
| Refund Payment | POST | `/shopify/{id}/orders/{orderId}/refund?tenant=hexagondev` |

---

## 🎯 Common Use Cases

### Use Case 1: Sync CRM Contact to Shopify
```json
POST /shopify/1/customers?tenant=hexagondev
{
    "contact_id": 456
}
```

### Use Case 2: Create Order with Payment
```json
POST /shopify/1/orders?tenant=hexagondev
{
    "line_items": [{"title": "Product", "price": "50", "quantity": 1}],
    "customer": {"email": "customer@example.com"},
    "financial_status": "paid",
    "transactions": [
        {"kind": "sale", "status": "success", "amount": "50", "gateway": "manual"}
    ]
}
```

### Use Case 3: Process Refund
```json
POST /shopify/1/orders/5678901234/refund?tenant=hexagondev
{
    "amount": "50.00",
    "gateway": "manual",
    "note": "Customer refund"
}
```

---

## 🔧 Troubleshooting

### Error: "Invalid API key or access token"
**Solution:** Re-install the app using the install URL to get a fresh access token.

### Error: "This action requires merchant approval for read_orders scope"
**Solution:** The app needs additional permissions. Re-install with updated scopes.

### Error: "Shop with ID X not found"
**Solution:** Verify the shop ID exists in your database using the list shops endpoint.

---

## 📞 Support

For issues or questions:
1. Check the Laravel logs: `storage/logs/laravel-{date}.log`
2. Verify Shopify credentials in `.env`
3. Ensure the shop is properly connected via the install flow

---

**Last Updated:** 2026-01-28
**Version:** 1.0.0
