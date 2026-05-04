const c_grid = require("../core/c_grid");
const { GameObjectPools } = require("../core/object_pool");

//Basic .IO World Management
//***********************************************************************************************************************
//***********************************************************************************************************************
class IOWorld {
    constructor(name, w, h) {
        this.name = name;
        this.w = w; this.h = h;

        this.CD = new c_grid(50); // better collision

        // Initialize object pools for better memory management
        this.objectPools = new GameObjectPools();

        console.log("Created World: " + name + " " + w + ", " + h);
    }
    //------------------------------------------------------------------------------------------------------------------
    //------------------------------------------------------------------------------------------------------------------
    RandInt(n) { return Math.floor(Math.random() * n); }
    
    GetUnit(id) { return this.CD.GetObj(id); }

    MLerp(start, end, amt) { return (1 - amt) * start + amt * end }
    //--------------------------------------------------------------------------------------------------------------
    //--------------------------------------------------------------------------------------------------------------
    AABB(A, B) { return (A.x < B.x + B.w && A.x + A.w > B.x && A.y < B.y + B.h && A.y + A.h > B.y); }

    CircleCollision(x1, y1, r1, x2, y2, r2) { return ((x1 - x2) * (x1 - x2) + (y1 - y2) * (y1 - y2)) <= ((r1 + r2) * (r1 + r2)); }
    //------------------------------------------------------------------------------------------------------------------
    //------------------------------------------------------------------------------------------------------------------
    CreateDynamic(type, x, y, z, r, w, h, radius, speed, color = 0) {
        // Use object pool for better performance
        // const d = this.objectPools.getFood(type, x, y, z, r, w, h, radius, speed, color);
        // d.id = this.CD.GID + 1; // Assign unique ID
        // this.CD.GID++;

        // this.CD.Update(d);
        // return d;

        let d = this.CD.ObjDefault("dynamic", type, x, y, z, r, w, h, radius, speed);
        d.color = color;

        this.CD.Update(d);
        return d;
    }
    //------------------------------------------------------------------------------------------------------------------
    //------------------------------------------------------------------------------------------------------------------
    CreateUnit(type, x, y, z, r, w, h, radius, speed, color) {
        let d = this.CD.ObjDefault("unit", type, x, y, z, r, w, h, radius, speed);

        d.isAI = 0; d.t_time = 1; d.t_current = 0; d.color = color; d.parts = [];
        d.boost = 0; d.boost_time = 0; d.boost_cooldown = 0.5;
        d.ox = x; d.oy = y; // last offset x/y

        this.CD.Update(d);
        return d;
    }
    //--------------------------------------------------------------------------------------------------------------
    //--------------------------------------------------------------------------------------------------------------
    GetNETDynamic(obj) {//Simple network Array of Data (Ints)
        return [obj.type, Math.floor(obj.x), Math.floor(obj.y), Math.floor(obj.z), Math.floor(obj.r),
        Math.floor(obj.w), Math.floor(obj.h), Math.floor(obj.radius), obj.angle.toFixed(2),
        obj.color];
    }
    //--------------------------------------------------------------------------------------------------------------
    //--------------------------------------------------------------------------------------------------------------
    GetNETUnit(obj) {//Simple network Array of Data (Ints)
        return [obj.type, Math.floor(obj.x), Math.floor(obj.y), Math.floor(obj.z), Math.floor(obj.r),
        Math.floor(obj.w), Math.floor(obj.h), Math.floor(obj.radius), obj.angle.toFixed(2),
        Math.floor(obj.hp), Math.floor(obj.max_hp), Math.floor(obj.tx), Math.floor(obj.ty),
        obj.color, obj.isLead ? 1 : 0, obj.boost, obj.bright, obj.owner];
    }
    //------------------------------------------------------------------------------------------------------------------
    //------------------------------------------------------------------------------------------------------------------
    GetView(d) {
        // Pre-calculate view parameters
        const cwh = Math.floor((2400 / this.CD.cell_size) / 2); // Zoomed Play View

        // Use optimized area queries
        const dynamics = this.CD.GetObjsAreaFAST(d.cx, d.cy, "dynamic", cwh);
        const units = this.CD.GetObjsAreaFAST(d.cx, d.cy, "unit", cwh);

        const OUT = {
            dynamics: {},
            units: {}
        };

        // Convert to arrays for faster iteration and network transfer
        for (const [oid, obj] of Object.entries(dynamics)) {
            OUT.dynamics[oid] = this.GetNETDynamic(obj);
        }

        for (const [oid, obj] of Object.entries(units)) {
            OUT.units[oid] = this.GetNETUnit(obj);
        }

        return OUT; // Optimized Data
    }
    //------------------------------------------------------------------------------------------------------------------
    //------------------------------------------------------------------------------------------------------------------
    WProcess(dt) {
        //basic world process

        //Grid/CD process
        this.CD.Process(dt);

        // Clean up removed objects and return them to pools
        this.cleanupRemovedObjects();
    }

    // Clean up removed objects and return them to object pools
    cleanupRemovedObjects() {
        const removedObjects = [];

        // Collect all removed objects
        for (const [oid, obj] of Object.entries(this.CD.all)) {
            if (obj.remove === 1) {
                removedObjects.push(obj);
            }
        }

        // Return objects to appropriate pools
        for (const obj of removedObjects) {
            if (obj.cat === "dynamic") {
                this.objectPools.releaseFood(obj);
            } else if (obj.cat === "unit") {
                this.objectPools.releaseSnakePart(obj);
            }
        }
    }


}

module.exports = IOWorld;