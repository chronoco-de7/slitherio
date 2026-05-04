const NanoTimer = require('nanotimer');

//***********************************************************************************************************************
//***********************************************************************************************************************
class MyNTimer {
    constructor(c0, c1, c2, c3, c4) {//callbacks (fastest, fast, slower)
        this.NT0 = new NanoTimer(); 
        this.NT1 = new NanoTimer(); 
        this.NT2 = new NanoTimer();
        this.NT3 = new NanoTimer(); 
        this.NT4 = new NanoTimer();

        // Cache last timestamps to avoid repeated Date.now() calls
        this.lastTimes = [Date.now(), Date.now(), Date.now(), Date.now(), Date.now()];
        
        // Pre-calculate intervals for better performance
        this.intervals = ['33m', '50m', '3s', '30s', '60s'];
        this.callbacks = [c0, c1, c2, c3, c4];

        // Set up optimized timers
        this.NT0.setInterval(() => this.executeCallback(0), '', this.intervals[0]);
        this.NT1.setInterval(() => this.executeCallback(1), '', this.intervals[1]);
        this.NT2.setInterval(() => this.executeCallback(2), '', this.intervals[2]);
        this.NT3.setInterval(() => this.executeCallback(3), '', this.intervals[3]);
        this.NT4.setInterval(() => this.executeCallback(4), '', this.intervals[4]);
    }
    
    // Optimized callback execution with cached timing
    executeCallback(index) {
        const now = Date.now();
        const dt = (now - this.lastTimes[index]) / 1000; // Convert to seconds
        this.lastTimes[index] = now;
        this.callbacks[index](dt);
    }
    
    // Clean up method for proper resource management
    destroy() {
        this.NT0.clearInterval();
        this.NT1.clearInterval();
        this.NT2.clearInterval();
        this.NT3.clearInterval();
        this.NT4.clearInterval();
    }
}

module.exports = MyNTimer;