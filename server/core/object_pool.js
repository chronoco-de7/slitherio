//***********************************************************************************************************************
// Object Pool for frequently created/destroyed objects
//***********************************************************************************************************************

class ObjectPool {
    constructor(createFn, resetFn, initialSize = 10) {
        this.createFn = createFn;
        this.resetFn = resetFn;
        this.pool = [];
        this.initialSize = initialSize;
        
        // Pre-populate pool
        for (let i = 0; i < initialSize; i++) {
            this.pool.push(createFn());
        }
    }
    
    // Get object from pool or create new one
    get(...args) {
        if (this.pool.length > 0) {
            const obj = this.pool.pop();
            this.resetFn(obj, ...args);
            return obj;
        }
        return this.createFn(...args);
    }
    
    // Return object to pool
    release(obj) {
        if (obj && this.pool.length < this.initialSize * 2) {
            this.pool.push(obj);
        }
    }
    
    // Clear pool
    clear() {
        this.pool.length = 0;
    }
    
    // Get pool size
    size() {
        return this.pool.length;
    }
}

// Specialized pools for common game objects
class GameObjectPools {
    constructor() {
        // Food object pool
        this.foodPool = new ObjectPool(
            () => ({
                id: 0,
                cat: "dynamic",
                type: 1,
                x: 0, y: 0, z: 0,
                r: 0, w: 0, h: 0,
                radius: 0, angle: 0,
                speed: 0, vx: 0, vy: 0,
                hp: 1, max_hp: 1,
                remove: 0, color: 0,
                origin_x: 0, origin_y: 0,
                tx: 0, ty: 0
            }),
            (obj, type, x, y, z, r, w, h, radius, speed, color = 0) => {
                obj.cat = "dynamic";
                obj.type = type;
                obj.x = x; obj.y = y; obj.z = z;
                obj.r = r; obj.w = w; obj.h = h;
                obj.radius = radius; obj.angle = 0;
                obj.speed = speed; obj.vx = 0; obj.vy = 0;
                obj.hp = 1; obj.max_hp = 1;
                obj.remove = 0; obj.color = color;
                obj.origin_x = x; obj.origin_y = y;
                obj.tx = x; obj.ty = y;
            }
        );
        
        // Snake part pool
        this.snakePartPool = new ObjectPool(
            () => ({
                id: 0,
                cat: "unit",
                type: 1,
                x: 0, y: 0, z: 0,
                r: 0, w: 0, h: 0,
                radius: 0, angle: 0,
                speed: 0, vx: 0, vy: 0,
                hp: 1, max_hp: 1,
                remove: 0, color: "",
                isAI: 0, isLead: false,
                owner: -1, bright: 0,
                tx: 0, ty: 0,
                t_time: 1, t_current: 0,
                boost: 0, boost_time: 0, boost_cooldown: 0.5,
                ox: 0, oy: 0, parts: []
            }),
            (obj, type, x, y, z, r, w, h, radius, speed, color) => {
                obj.cat = "unit";
                obj.type = type;
                obj.x = x; obj.y = y; obj.z = z;
                obj.r = r; obj.w = w; obj.h = h;
                obj.radius = radius; obj.angle = 0;
                obj.speed = speed; obj.vx = 0; obj.vy = 0;
                obj.hp = 1; obj.max_hp = 1;
                obj.remove = 0; obj.color = color;
                obj.isAI = 0; obj.isLead = false;
                obj.owner = -1; obj.bright = 0;
                obj.tx = x; obj.ty = y;
                obj.t_time = 1; obj.t_current = 0;
                obj.boost = 0; obj.boost_time = 0; obj.boost_cooldown = 0.5;
                obj.ox = x; obj.oy = y;
                obj.parts = [];
            }
        );
    }
    
    // Get food object from pool
    getFood(type, x, y, z, r, w, h, radius, speed, color = 0) {
        const food = this.foodPool.get(type, x, y, z, r, w, h, radius, speed, color);
        return food;
    }
    
    // Release food object back to pool
    releaseFood(food) {
        this.foodPool.release(food);
    }
    
    // Get snake part from pool
    getSnakePart(type, x, y, z, r, w, h, radius, speed, color) {
        const part = this.snakePartPool.get(type, x, y, z, r, w, h, radius, speed, color);
        return part;
    }
    
    // Release snake part back to pool
    releaseSnakePart(part) {
        this.snakePartPool.release(part);
    }
    
    // Clear all pools
    clear() {
        this.foodPool.clear();
        this.snakePartPool.clear();
    }
}

module.exports = { ObjectPool, GameObjectPools };
