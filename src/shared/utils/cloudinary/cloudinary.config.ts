import { v2 as cloudinary } from "cloudinary";
import { env } from "../../../config/env.js";

export const cloudinaryConfig = () => {
  cloudinary.config({
    cloud_name: (env.CLOUDINARY_CLOUD_NAME || env.CLOUD_NAME),
    api_key: (env.CLOUDINARY_API_KEY || env.API_KEY),
    api_secret: (env.CLOUDINARY_API_SECRET || env.API_SECRET),
    secure: true,
  });
  return cloudinary;
};
