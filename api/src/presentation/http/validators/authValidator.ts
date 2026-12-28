import Joi, { type ObjectSchema } from "joi";
import type { LoginCredentials } from "../../../domain/auth";

const authSchema: ObjectSchema<LoginCredentials> =
  Joi.object<LoginCredentials>({
    username: Joi.string().required(),
    password: Joi.string().required(),
  });

export = authSchema;
