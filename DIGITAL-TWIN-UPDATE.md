# Digital Twin Reconstruction Upgrade

Uploaded floorplans no longer use the layout classifier to replace the image with a generic airport template. The reconstruction path is now geometry-first:

1. Extract room polygons and wall segments from the uploaded image.
2. Keep the extracted polygons as the 3D floor and wall footprint, including non-rectangular geometry.
3. If `GEMINI_API_KEY` is set in `.env`, analyze readable room labels and map each label to one extracted room ID.
4. Place matching 3D assets for gates, baggage claim, security, check-in, retail, lounges, restrooms, elevators, and stairs.
5. When no readable label is found, retain the geometric inference and describe it as inferred rather than confirmed.

Set `GEMINI_API_KEY` in a local `.env` file to enable label reading. Without a key, the project still reconstructs the detected plan geometry and makes only spatial inferences.

Run `npm run lint` before starting the project. Use `npm run dev` for local development and `npm run build` for production.
