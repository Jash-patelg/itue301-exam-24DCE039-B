const EventEmitter = require('events');

class ParcelEvents extends EventEmitter {}

const parcelEvents = new ParcelEvents();

module.exports = parcelEvents;
