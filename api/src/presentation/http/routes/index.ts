import express from "express";
import type { AuthService } from "../../../application/authService";
import type { CategoryService } from "../../../application/categoryService";
import type { PaymentStatusService } from "../../../application/paymentStatusService";
import type { OrderService } from "../../../application/orderService";
import type { PaymentWebhookService } from "../../../application/paymentWebhookService";
import type { TokenService } from "../../../application/ports/services";
import type { ProductService } from "../../../application/productService";
import type { ShippingService } from "../../../application/shippingService";
import type { StorageService } from "../../../application/storageService";
import { createAuthController } from "../controllers/authController";
import { createCategoryController } from "../controllers/categoryController";
import { createOrderController } from "../controllers/orderController";
import { createPaymentController } from "../controllers/paymentController";
import { createProductController } from "../controllers/productController";
import { createShippingController } from "../controllers/shippingController";
import { createStorageController } from "../controllers/storageController";
import { createWebhookController } from "../controllers/webhookController";
import { createAuthMiddleware } from "../middlewares/auth";
import { createAuthRoutes } from "./auth";
import { createCategoryRoutes } from "./categories";
import { createOrderRoutes } from "./orders";
import { createPaymentRoutes } from "./payments";
import { createProductRoutes } from "./products";
import { createShippingRateRoutes } from "./shippingRates";
import { createStorageRoutes } from "./storage";
import { createWebhookRoutes } from "./webhooks";

export type HttpDependencies = {
  authService: AuthService;
  categoryService: CategoryService;
  orderService: OrderService;
  paymentWebhookService: PaymentWebhookService;
  paymentStatusService: PaymentStatusService;
  productService: ProductService;
  shippingService: ShippingService;
  storageService: StorageService;
  tokenService: TokenService;
};

export function createRouter(deps: HttpDependencies) {
  const auth = createAuthMiddleware(deps.tokenService);
  const router = express.Router();

  router.use("/auth", createAuthRoutes(createAuthController(deps.authService)));
  router.use(
    "/categories",
    createCategoryRoutes(createCategoryController(deps.categoryService), auth),
  );
  router.use(
    "/products",
    createStorageRoutes(createStorageController(deps.storageService), auth),
  );
  router.use(
    "/products",
    createProductRoutes(createProductController(deps.productService), auth),
  );
  // La errata "wehooks" es la URL configurada en Wompi: no cambiarla aquí.
  router.use(
    "/wehooks",
    createWebhookRoutes(createWebhookController(deps.paymentWebhookService)),
  );
  router.use(
    "/payments",
    createPaymentRoutes(createPaymentController(deps.paymentStatusService)),
  );
  router.use(
    "/shipping-rates",
    createShippingRateRoutes(
      createShippingController(deps.shippingService),
      auth,
    ),
  );
  router.use(
    "/orders",
    createOrderRoutes(createOrderController(deps.orderService), auth),
  );

  return router;
}
