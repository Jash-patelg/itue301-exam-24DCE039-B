const parcelEvents = require('../events/parcelEvents');

let isRegistered = false;

/**
 * Simulates an asynchronous 2-second SMS notification dispatch.
 */
function simulateSmsDispatch({ trackingId, destinationCity, customerEmail }) {
  return new Promise((resolve) => {
    setTimeout(() => {
      console.log(
        `[${new Date().toISOString()}] [NOTIFY] done - SMS sent for ${trackingId} to ${customerEmail} (Destination: ${destinationCity})`
      );
      resolve();
    }, 2000);
  });
}

/**
 * Registers parcel notification event listeners once at server startup.
 */
function registerNotificationListeners() {
  if (isRegistered) {
    return;
  }

  parcelEvents.on('parcel-booked', (payload) => {
    try {
      if (!payload || typeof payload !== 'object' || !payload.trackingId) {
        throw new Error('Invalid parcel-booked notification payload.');
      }
      const { trackingId, destinationCity, customerEmail } = payload;
      console.log(
        `[${new Date().toISOString()}] [NOTIFY] start - Dispatching SMS notification for ${trackingId} (${destinationCity}) to ${customerEmail}`
      );

      // Fire-and-forget asynchronous processing with isolated error handling
      simulateSmsDispatch({ trackingId, destinationCity, customerEmail }).catch((err) => {
        console.error(`[${new Date().toISOString()}] [NOTIFY] error:`, err.message);
      });
    } catch (err) {
      console.error(`[${new Date().toISOString()}] [NOTIFY] listener error:`, err.message);
    }
  });

  isRegistered = true;
}

module.exports = {
  registerNotificationListeners
};
