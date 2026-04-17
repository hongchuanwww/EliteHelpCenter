'use strict';

const COS = require('cos-nodejs-sdk-v5');
const tcb = require('@cloudbase/node-sdk');
const XLSX = require('xlsx');

const COS_BUCKET  = 'posters-1317490131';
const COS_REGION  = 'ap-guangzhou';
const TCB_ENV     = 'elite-server-9ga8wej6a3b762ad';
const ADMIN_PASS  = 'admin123';
const PAGE_SIZE   = 20;

const cos = new COS({ SecretId: process.env.SECRETID, SecretKey: process.env.SECRETKEY });
const app = tcb.init({ env: TCB_ENV });
const db  = app.database();

const CORS_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type,x-admin-password',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
};

function resp(statusCode, body) {
  return { statusCode, headers: CORS_HEADERS, body: JSON.stringify(body) };
}

function uploadBase64(base64, key, contentType) {
  return new Promise((resolve, reject) => {
    cos.putObject({
      Bucket: COS_BUCKET, Region: COS_REGION, Key: key,
      Body: Buffer.from(base64, 'base64'), ContentType: contentType,
    }, (err) => {
      if (err) return reject(err);
      resolve(`https://${COS_BUCKET}.cos.${COS_REGION}.myqcloud.com/${key}`);
    });
  });
}

const BASE_ISSUE_NO = 300;

async function getNextIssueNo() {
  const res = await db.collection('submissions')
    .orderBy('timestamp', 'desc').limit(1).field({ issueNo: true }).get();
  if (res.data.length === 0) return BASE_ISSUE_NO;
  const maxNo = parseInt(res.data[0].issueNo, 10);
  return (isNaN(maxNo) || maxNo < BASE_ISSUE_NO) ? BASE_ISSUE_NO : maxNo + 1;
}

exports.main_handler = async (event) => {
  // SCF Web函数 passes request via event.httpMethod / event.path
  const method = (event.httpMethod || '').toUpperCase();
  const path   = event.path || '/';

  // CORS preflight
  if (method === 'OPTIONS') return resp(200, '');

  // ── GET /next-issue-no ────────────────────────────────────
  if (method === 'GET' && path.includes('next-issue-no')) {
    try {
      const issueNo = await getNextIssueNo();
      return resp(200, { success: true, issueNo });
    } catch (e) {
      return resp(500, { success: false, error: e.message });
    }
  }

  // ── POST /submit ─────────────────────────────────────────
  if (method === 'POST' && path.includes('submit')) {
    try {
      const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
      const {
        date, insured, insType, product,
        incident, amount, turnaround, broker, caseReview,
        openid, posterBase64, docBase64, docExt,
      } = body;

      // Auto-generate issue number
      const issueNo = await getNextIssueNo();

      const ts     = Date.now();
      const prefix = `submissions/${ts}`;

      const posterUrl = posterBase64
        ? await uploadBase64(posterBase64, `${prefix}/poster.png`, 'image/png') : '';
      const docUrl = docBase64
        ? await uploadBase64(docBase64, `${prefix}/doc.${docExt || 'jpg'}`, 'image/jpeg') : '';

      const result = await db.collection('submissions').add({
        date, issueNo, insured, insType, product,
        incident, amount, turnaround, broker, caseReview,
        openid: openid || '', posterUrl, docUrl,
        timestamp: ts, createdAt: new Date().toISOString(),
      });

      return resp(200, { success: true, id: result.id, issueNo });
    } catch (e) {
      return resp(500, { success: false, error: e.message });
    }
  }

  // ── GET /export ───────────────────────────────────────────
  if (method === 'GET' && path.includes('export')) {
    const qs      = event.queryStringParameters || {};
    if (qs.password !== ADMIN_PASS) return resp(401, { success: false, error: '密码错误' });

    try {
      let all = [], skip = 0;
      while (true) {
        const batch = await db.collection('submissions')
          .orderBy('timestamp', 'asc').skip(skip).limit(1000).get();
        all = all.concat(batch.data);
        if (batch.data.length < 1000) break;
        skip += 1000;
      }

      const rows = all.map(r => ({
        '期号':           r.issueNo != null ? r.issueNo : '',
        '日期':           r.date || '',
        '客户':           r.insured || '',
        '险种':           r.insType || '',
        '产品及保费':     r.product || '',
        '出险事由':       r.incident || '',
        '理赔金额':       r.amount || '',
        '理赔时效':       r.turnaround || '',
        '经纪人':         r.broker || '',
        '理赔详情及重点关注': r.caseReview || '',
        '提交时间':       r.createdAt || '',
      }));

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, '理赔数据');
      const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      return {
        statusCode: 200,
        isBase64Encoded: true,
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': 'attachment; filename=submissions.xlsx',
          'Access-Control-Allow-Origin': '*',
        },
        body: buf.toString('base64'),
      };
    } catch (e) {
      return resp(500, { success: false, error: e.message });
    }
  }

  // ── GET /list ────────────────────────────────────────────
  if (method === 'GET' && path.includes('list')) {
    const qs      = event.queryStringParameters || {};
    const reqPass = qs.password || '';
    if (reqPass !== ADMIN_PASS) return resp(401, { success: false, error: '密码错误' });

    try {
      const page     = parseInt(qs.page || '1', 10);
      const skip     = (page - 1) * PAGE_SIZE;
      const countRes = await db.collection('submissions').count();
      const listRes  = await db.collection('submissions')
        .orderBy('timestamp', 'desc').skip(skip).limit(PAGE_SIZE).get();
      return resp(200, {
        success: true, total: countRes.total,
        page, pageSize: PAGE_SIZE, data: listRes.data,
      });
    } catch (e) {
      return resp(500, { success: false, error: e.message });
    }
  }

  // ── POST /delete-all ──────────────────────────────────────
  if (method === 'POST' && path.includes('delete-all')) {
    try {
      const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
      if (body.password !== ADMIN_PASS) return resp(401, { success: false, error: '密码错误' });
      const _ = db.command;
      const result = await db.collection('submissions').where({ _id: _.exists(true) }).remove();
      return resp(200, { success: true, deleted: result.deleted });
    } catch (e) {
      return resp(500, { success: false, error: e.message });
    }
  }

  // ── POST /delete ──────────────────────────────────────────
  if (method === 'POST' && path.includes('delete')) {
    try {
      const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
      if (body.password !== ADMIN_PASS) return resp(401, { success: false, error: '密码错误' });
      const { ids } = body;
      if (!ids) return resp(400, { success: false, error: '缺少 ids 参数' });
      const idList = Array.isArray(ids) ? ids : [ids];
      const _ = db.command;
      const result = await db.collection('submissions').where({ _id: _.in(idList) }).remove();
      return resp(200, { success: true, deleted: result.deleted });
    } catch (e) {
      return resp(500, { success: false, error: e.message });
    }
  }

  return resp(404, { success: false, error: 'Not found' });
};
