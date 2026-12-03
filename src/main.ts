import { createApp } from "./app.composition.ts";


const port = Number(process.env.PORT) || 3000;


//TODO: crear la app de express
const server = createApp().listen(port, () => {
    console.log(`Server is running on port ${port}`);
});

server.on("error", (error) => {
    console.error("Error starting the server:", error);
    process.exitCode = 1;
})