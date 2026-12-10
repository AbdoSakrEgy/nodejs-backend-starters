import { cloudinaryConfig } from "./cloudinary.config.js";
import { env } from "../../../config/env.js";
import { pipeline } from "node:stream/promises";
import { createReadStream } from "node:fs";
import type { UploadApiResponse } from "cloudinary";
import { Readable } from "node:stream";
import axios from "axios";

// ============================ uploadSingleFile ============================
export const uploadSingleFile = async ({
  fileLocation,
  storagePathOnCloudinary = `${env.APP_NAME}`,
}: {
  fileLocation: string;
  storagePathOnCloudinary: string;
}) => {
  const { public_id, secure_url } = await cloudinaryConfig().uploader.upload(
    fileLocation,
    {
      folder: `${env.APP_NAME}/${storagePathOnCloudinary}`,
      resource_type: "auto",
    },
  );

  return { public_id, secure_url };
};

// ============================ uploadManyFiles ============================
export const uploadManyFiles = async ({
  fileLocationArr = [],
  storagePathOnCloudinary = `${env.APP_NAME}`,
}: {
  fileLocationArr: string[];
  storagePathOnCloudinary: string;
}) => {
  const files = [];
  for (const item of fileLocationArr) {
    const { public_id, secure_url } = await uploadSingleFile({
      fileLocation: item,
      storagePathOnCloudinary,
    });
    files.push({ public_id, secure_url });
  }
  return files;
};

// ============================ destroySingleFile ============================
export const destroySingleFile = async ({
  public_id,
}: {
  public_id: string;
}) => {
  await cloudinaryConfig().uploader.destroy(public_id);
};

// ============================ destroyManyFiles ============================
export const destroyManyFiles = async ({
  public_ids = [],
}: {
  public_ids: string[];
}) => {
  await cloudinaryConfig().api.delete_resources(public_ids);
};

// ============================ deleteByPrefix ============================
export const deleteByPrefix = async ({
  storagePathOnCloudinary,
}: {
  storagePathOnCloudinary: string;
}) => {
  await cloudinaryConfig().api.delete_resources_by_prefix(
    `${env.APP_NAME}/${storagePathOnCloudinary}`,
  );
};

// ============================ deleteFolder ============================
export const deleteFolder = async ({
  storagePathOnCloudinary,
}: {
  storagePathOnCloudinary: string;
}) => {
  await cloudinaryConfig().api.delete_folder(
    `${env.APP_NAME}/${storagePathOnCloudinary}`,
  );
};

// ============================ uploadStreamSingleFile ============================
export const uploadStreamSingleFile = async ({
  fileLocation,
  storagePathOnCloudinary = `${env.APP_NAME}`,
}: {
  fileLocation: string;
  storagePathOnCloudinary?: string;
}): Promise<UploadApiResponse> => {
  // create new promise because (.upload_stream) don't return promis like (.upload) but return  (writable stream)
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinaryConfig().uploader.upload_stream(
      {
        folder: `${env.APP_NAME}/${storagePathOnCloudinary}`,
        resource_type: "auto",
      },
      (error, result) => {
        // Callback that receives the upload result
        if (error) {
          // If an error occurs during upload
          reject(error); // Reject the Promise
          return;
        }
        if (!result) {
          // If no result is returned
          reject(new Error("Cloudinary upload failed"));
          return;
        }
        resolve(result); // If upload succeeds, return the file details
      },
    );

    pipeline(
      createReadStream(fileLocation), // Readable Stream that reads the file gradually from Disk
      uploadStream, // Writable Stream that receives the data and uploads it to Cloudinary
    ).catch(reject);
  });
};

// ============================ getCloudinaryStream ============================
export const getCloudinaryStream = async (url: string) => {
  // Parse the URL to validate its protocol and hostname
  const parsedUrl = new URL(url);
  // Allow only HTTPS Cloudinary URLs
  if (
    parsedUrl.protocol !== "https:" ||
    !(
      parsedUrl.hostname === "res.cloudinary.com" ||
      parsedUrl.hostname.endsWith(".res.cloudinary.com")
    )
  ) {
    throw new Error("Invalid Cloudinary URL");
  }

  const response = await axios.get<Readable>(url, {
    // Return the response as a (Readable Stream) instead of loading the entire file into memory
    responseType: "stream",
    maxRedirects: 0,
  });

  return {
    stream: response.data, // The (Readable Stream) containing the downloaded file
    contentType: response.headers["content-type"], // The file MIME type (e.g. image/jpeg or application/pdf)
  };
};
