import "dotenv/config";
import connectDB from "./src/config/db.js";
import app from "./src/app.js";

await connectDB();

app.listen((3000), () => {
    console.log("Server started on PORT 3000");
});


