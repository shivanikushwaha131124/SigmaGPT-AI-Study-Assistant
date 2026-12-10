import jwt from "jsonwebtoken";

export const protect = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Not authorized, no token provided" });
    }

    const token = authHeader.split(" ")[1];
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || "sigmagpt_dev_secret_key");
        req.userId = decoded.userId;
        next();
    } catch (err) {
        return res.status(401).json({ error: "Not authorized, invalid or expired token" });
    }
};
