import app from "./app";
import pool from "./configs/db";
import initSocket from "./configs/socket";
import http from "http";
const PORT = process.env.PORT;
pool.query('SELECT NOW()', (err, res) => {
    if (err) {
        console.error('Failed to connect to DB', err);
        process.exit(1); // exit if DB fails
    } else {
        console.log('Connected to DB at', res.rows[0].now);
        const httpServer = http.createServer(app);
        const io = initSocket(httpServer);
        app.set("io", io);
        httpServer.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
            console.log("Socket is running");
        });
    }
});