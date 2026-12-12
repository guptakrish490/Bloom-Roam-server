import app from "./app.js";
import { PORT } from "./configs/env.config.js";

app.listen(PORT, () => {
    console.log(`Server is running at https://localhost/${PORT}.`);
});
