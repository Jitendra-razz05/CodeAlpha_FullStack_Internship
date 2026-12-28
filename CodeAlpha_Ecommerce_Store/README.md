# ShopSphere — Simple E-Commerce Store (CodeAlpha Internship)

A clean, responsive Full Stack E-Commerce Store built with HTML5, CSS3, Vanilla JavaScript, Node.js, Express.js, and MongoDB (Mongoose).

## Features

- **Product Browsing & Search**: Browse featured/all products, filter by category, search by keyword, and view detailed product pages.
- **Persistent Cart (MongoDB)**: Add items, increment/decrement quantity, remove items, clear cart, and view calculated subtotals and totals.
- **Authentication & Authorization**: Secure user registration and login using `bcrypt` password hashing and JWT bearer tokens.
- **Cash on Delivery Checkout**: Validated shipping address form, server-side price & stock verification, and automatic stock decrement.
- **Order History**: View placed orders with item breakdowns and current order status.
- **Admin Console (`orders.html` when logged in as admin)**: Add, edit, and delete products; view all customer orders and update order statuses (`Pending`, `Processing`, `Shipped`, `Delivered`, `Cancelled`).

## Technology Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript (Fetch API)
- **Backend**: Node.js, Express.js
- **Database**: MongoDB + Mongoose (`codealpha_ecommerce`)
- **Security**: `bcrypt`, `jsonwebtoken`, `dotenv`, `cors`

## Folder Structure

```text
CodeAlpha_Ecommerce_Store/
├── frontend/
│   ├── assets/
│   │   └── placeholder-product.svg
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── api.js
│   │   ├── auth.js
│   │   ├── cart.js
│   │   ├── checkout.js
│   │   ├── config.js
│   │   ├── index.js
│   │   ├── orders.js
│   │   ├── product-details.js
│   │   └── products.js
│   ├── cart.html
│   ├── checkout.html
│   ├── index.html
│   ├── login.html
│   ├── orders.html
│   ├── product-details.html
│   ├── products.html
│   └── register.html
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── cartController.js
│   │   ├── orderController.js
│   │   └── productController.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── models/
│   │   ├── Order.js
│   │   ├── Product.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── cartRoutes.js
│   │   ├── orderRoutes.js
│   │   └── productRoutes.js
│   ├── .env.example
│   ├── package.json
│   ├── seed.js
│   └── server.js
├── .gitignore
└── README.md
```

## Installation & Setup

### 1. Backend Setup

```bash
cd backend
npm install
```

Create `backend/.env` from `backend/.env.example`:

```bash
cp .env.example .env
```

### 2. MongoDB Atlas Setup

1. Create a free MongoDB Atlas cluster at [https://www.mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Create a database user and allow network access (e.g., `0.0.0.0/0` for cloud hosting).
3. Copy your MongoDB Atlas connection string and paste it into `backend/.env` as `MONGO_URI`, ensuring the database name is `codealpha_ecommerce`:

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>.mongodb.net/codealpha_ecommerce?retryWrites=true&w=majority
```

4. (Optional) Seed sample products and an admin user:

```bash
npm run seed
```

5. Start the backend server:

```bash
npm start
```

### 3. Frontend Setup

Open `frontend/js/config.js` and replace `PRODUCTION_API_URL` with your deployed backend URL:

```js
const PRODUCTION_API_URL = "https://your-ecommerce-backend.onrender.com/api";
```

For local testing, serve the `frontend/` directory with any static server (e.g. `npx serve frontend` or VS Code Live Server).

## Environment Variables (`backend/.env`)

| Variable | Description |
| --- | --- |
| `PORT` | Backend server port (default `5001`) |
| `MONGO_URI` | MongoDB Atlas connection string for `codealpha_ecommerce` |
| `JWT_SECRET` | Secret key for signing JWT tokens |
| `JWT_EXPIRES_IN` | Token expiration (e.g. `7d`) |
| `FRONTEND_URL` | Comma-separated allowed CORS origins |

## API Endpoints

- `GET /api/health` — Health check
- `POST /api/auth/register` — Register user
- `POST /api/auth/login` — Login user
- `GET /api/auth/me` — Current user profile (Auth)
- `GET /api/products` — List/search products (`?search=&category=`)
- `GET /api/products/:id` — Single product details
- `POST /api/products` — Create product (Admin)
- `PUT /api/products/:id` — Update product (Admin)
- `DELETE /api/products/:id` — Delete product (Admin)
- `GET /api/cart` — Get cart (Auth)
- `POST /api/cart` — Add to cart (Auth)
- `PUT /api/cart/:productId` — Update cart item quantity (Auth)
- `DELETE /api/cart/:productId` — Remove item from cart (Auth)
- `DELETE /api/cart` — Clear cart (Auth)
- `POST /api/orders` — Place COD order (Auth)
- `GET /api/orders/my` — Get user orders (Auth)
- `GET /api/orders` — Get all orders (Admin)
- `PUT /api/orders/:id/status` — Update order status (Admin)

## Deployment Instructions

1. **Database (MongoDB Atlas)**: Ensure your Atlas cluster IP access list allows your Render service.
2. **Backend (Render)**:
   - Push `CodeAlpha_Ecommerce_Store` to GitHub.
   - Create a Web Service on Render pointing to `backend/` (Build: `npm install`, Start: `npm start`).
   - Add environment variables (`MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `FRONTEND_URL`).
3. **Frontend (Vercel or Netlify)**:
   - Update `PRODUCTION_API_URL` in `frontend/js/config.js` to your Render URL + `/api`.
   - Deploy the `frontend/` directory to Vercel or Netlify.
   - Add the deployed frontend URL to `FRONTEND_URL` in Render environment variables.

## Screenshots

- _Add screenshots of Home, Products, Cart, Checkout, and Order History pages here after deployment._
