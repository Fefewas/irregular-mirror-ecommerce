import Joi, { type ObjectSchema } from "joi";
import type { LoginCredentials } from "../types/auth";

const authSchema: ObjectSchema<LoginCredentials> =
  Joi.object<LoginCredentials>({
    username: Joi.string().required(),
    password: Joi.string().required(),
  });

export = authSchema;
