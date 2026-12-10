import redis from "../configs/redis";

const lockSeats = async (seat_id: number, show_id: number, user_id: number) => {
    const lockKey = `seat:${seat_id}:show:${show_id}`;
    const lockValue = user_id.toString();

    const result = await redis.set(lockKey, lockValue, {
        nx: true,
        ex: 300
    });

    return result;
}

const unlockSeats = async (seat_id: number, show_id: number, user_id: number) => {
    const lockKey = `seat:${seat_id}:show:${show_id}`;
    const result = await redis.del(lockKey);
    return result;
}

export {
    lockSeats,
    unlockSeats
}