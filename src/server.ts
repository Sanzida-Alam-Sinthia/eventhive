import app from "./app.js";
import config from "./config/env.js";

const main = async () => {
  app.listen(Number(config.port), () => {
    console.log(`The Express server is running on the port ${config.port}`);
  });
};

main();