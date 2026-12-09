import ratelimit from "express-rate-limit";

const limiter = ratelimit({
    windowMs: 60 * 1000, // 1 minute
    max: 5, // Limit each IP to 5 requests per windowMs
    message: { message: "Please wait a minute before sending another message." },
});

export default limiter;
