import 'jp-place-points/browser.js';
const result = JpPlacePoints.regionAtWithConfidence(35.6812, 139.7671);
const place = JpPlacePoints.getPlace('JP-13');
console.log(result.prefecture?.name, place?.lat);
