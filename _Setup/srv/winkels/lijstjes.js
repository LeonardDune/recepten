// De plaatselijke winkels. Webshops komen hier niet bij: die horen het mandje te kunnen vullen, zie webshop.js. De app maakt er een lijstje van om te mailen, te delen of mee te nemen.
//   mail, tel   zo bestel je; allebei mag leeg blijven
const lijst = (x) => ({ kort: x.naam, ...x, lijst: true });
export default [
  lijst({ id: 'slager', naam: 'Slagerij van Stuijvenberg', kort: 'Slager', mail: 'info@slagerijvanstuijvenberg.nl', tel: '079 593 1425' }),
  lijst({ id: 'eshuis', naam: 'Bakkerij Eshuis', kort: 'Eshuis', mail: 'versbakkerijeshuis@xs4all.nl', tel: '079 593 1348' }),
  lijst({ id: 'farmshop', naam: 'The Farm Shop', kort: 'Farm Shop', tel: '079 593 3421' })
];
