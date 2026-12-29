/** Raíz de composición: el único lugar que une puertos con implementaciones. */
import { randomBytes } from "node:crypto";
import { AuthService } from "../application/authService";
import { CategoryService } from "../application/categoryService";
import { OrderService } from "../application/orderService";
import { PaymentEmailOutboxService } from "../application/paymentEmailOutboxService";
import { PaymentStatusService } from "../application/paymentStatusService";
import { PaymentWebhookService } from "../application/paymentWebhookService";
import { ProductService } from "../application/productService";
import { ShippingService } from "../application/shippingService";
import { StorageService } from "../application/storageService";
import { JwtTokenService } from "../infrastructure/auth/jwtTokenService";
import env = require("../infrastructure/config/env");
import { EmailService } from "../infrastructure/email/emailService";
import { createWompiCheckout } from "../infrastructure/payments/wompiCheckout";
import { WompiGateway } from "../infrastructure/payments/wompiGateway";
import { SupabaseCategoryRepository } from "../infrastructure/persistence/categoryRepository";
import { SupabaseOrderRepository } from "../infrastructure/persistence/orderRepository";
import { SupabasePaymentEmailOutboxRepository } from "../infrastructure/persistence/paymentEmailOutboxRepository";
import { SupabaseProductRepository } from "../infrastructure/persistence/productRepository";
import { SupabaseShippingRateRepository } from "../infrastructure/persistence/shippingRateRepository";
import supabase = require("../infrastructure/persistence/supabaseClient");
import { SupabaseImageStorage } from "../infrastructure/storage/supabaseImageStorage";

export const categoryRepository = new SupabaseCategoryRepository(supabase);
export const productRepository = new SupabaseProductRepository(supabase);
export const orderRepository = new SupabaseOrderRepository(supabase);
export const shippingRateRepository = new SupabaseShippingRateRepository(
  supabase,
);
export const paymentEmailOutboxRepository =
  new SupabasePaymentEmailOutboxRepository(supabase);

export const emailService = new EmailService(env.email);
export const tokenService = new JwtTokenService(
  env.jwt.secret,
  env.jwt.expireTime,
);

export const authService = new AuthService(env.admin, tokenService);
export const categoryService = new CategoryService(categoryRepository);
export const productService = new ProductService(
  productRepository,
  categoryRepository,
);
export const shippingService = new ShippingService(shippingRateRepository);
export const storageService = new StorageService(
  new SupabaseImageStorage(supabase),
);
export const orderService = new OrderService(
  orderRepository,
  productRepository,
  shippingRateRepository,
  createWompiCheckout(env.wompi),
  () => randomBytes(3).toString("hex").toUpperCase(),
);
export const paymentEmailOutboxService = new PaymentEmailOutboxService(
  paymentEmailOutboxRepository,
  orderRepository,
  emailService,
);
export const wompiGateway = new WompiGateway(env.wompi);
export const paymentStatusService = new PaymentStatusService(wompiGateway);
export const paymentWebhookService = new PaymentWebhookService(
  wompiGateway,
  orderRepository,
  paymentEmailOutboxService,
);

export const trustProxy = env.trustProxy;
export const allowedOrigins = env.allowedOrigins;
