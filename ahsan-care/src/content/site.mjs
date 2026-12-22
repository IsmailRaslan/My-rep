// Facts about the business. Anything null is unknown: the site leaves it out,
// and `npm run build:production` refuses to build until the required ones are filled in.
export const site = {
  origin: 'https://ahsan-care.com',
  api: '/api/api/v1/public', // the base the current site's API answers on
  storageKey: 'ahsan-web',   // shared with the patient web app, so a consent choice carries over
  consentVersion: '2026-11-26',
  email: 'support@ahsan-care.com',
  emergency: '997',
  registration: '7054828632',
  stores: {
    apple: 'https://apps.apple.com/app/ahsan',
    google: 'https://play.google.com/store/apps/details?id=care.ahsan.app',
  },
  // { en, ar } or null
  licenceNumber: null,
  licensingBody: null,
  address: null,
  consultationHours: null,
  supportHours: null,
  replyTime: null,
};
export const requiredBeforeLaunch = ['licenceNumber', 'licensingBody', 'address', 'consultationHours', 'supportHours', 'replyTime'];

export const prices = { care: { 1: 499, 3: 1347, 6: 2394 }, app: { month: 49, year: 399 } };
