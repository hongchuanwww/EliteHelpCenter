'use strict';

const COS = require('cos-nodejs-sdk-v5');
const tcb = require('@cloudbase/node-sdk');

const COS_BUCKET = 'posters-1317490131';
const COS_REGION = 'ap-guangzhou';
const TCB_ENV    = 'elite-server-9ga8wej6a3b762ad';

const cos = new COS({ SecretId: process.env.SECRETID, SecretKey: process.env.SECRETKEY });
const app = tcb.init({ env: TCB_ENV });
const db  = app.database();

// Upload a base64 string to COS, return public URL
function uploadBase64(base64, key) {
  return new Promise((resolve, reject) => {
    const buffer = Buffer.from(base64, 'base64');
    cos.putObject({
      Bucket: COS_BUCKET,
      Region: COS_REGION,
      Key:    key,
      Body:   buffer,
      ContentType: key.endsWith('.png') ? 'image/png' : 'image/jpeg',
    }, (err, data) => {
      if (err) return reject(err);
      resolve(`https://${COS_BUCKET}.cos.${COS_REGION}.myqcloud.com/${key}`);
    });
  });
}

exports.main_handler = async (event) => {
  try {
    // API Gateway passes body as string
    const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;

    const {
      date, issueNo, insured, insType, product,
      incident, amount, turnaround, broker, caseReview,
      openid,
      posterBase64,   // base64 PNG of generated poster
      docBase64,      // base64 of uploaded document image (optional)
      docExt,         // 'jpg' or 'png'
    } = body;

    const ts = Date.now();
    const prefix = `submissions/${ts}`;

    // Upload poster PNG
    const posterUrl = posterBase64
      ? await uploadBase64(posterBase64, `${prefix}/poster.png`)
      : null;

    // Upload document image (optional)
    const docUrl = docBase64
      ? await uploadBase64(docBase64, `${prefix}/doc.${docExt || 'jpg'}`)
      : null;

    // Save metadata to CloudBase
    const record = {
      date, issueNo, insured, insType, product,
      incident, amount, turnaround, broker, caseReview,
      openid:    openid || '',
      posterUrl: posterUrl || '',
      docUrl:    docUrl || '',
      timestamp: ts,
      createdAt: new Date().toISOString(),
    };

    const result = await db.collection('submissions').add(record);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({ success: true, id: result.id }),
    };
  } catch (e) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ success: false, error: e.message }),
    };
  }
};
