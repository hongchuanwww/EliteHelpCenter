'use strict';

const express = require('express');
const COS     = require('cos-nodejs-sdk-v5');
const tcb     = require('@cloudbase/node-sdk');
const XLSX    = require('xlsx');

const app = express();
app.use(express.json({ limit: '50mb' }));

const COS_BUCKET = 'posters-1317490131';
const COS_REGION = 'ap-guangzhou';
const TCB_ENV    = 'elite-server-9ga8wej6a3b762ad';
const ADMIN_PASS = 'admin123';
const PAGE_SIZE  = 20;

const cos   = new COS({ SecretId: process.env.SECRETID, SecretKey: process.env.SECRETKEY });
const cloud = tcb.init({ env: TCB_ENV });
const db    = cloud.database();

// CORS
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,x-admin-password');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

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

app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'poster-api is running' });
});

// ── GET /next-issue-no ───────────────────────────────────────
app.get('/next-issue-no', async (req, res) => {
  try {
    const issueNo = await getNextIssueNo();
    res.json({ success: true, issueNo });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// ── POST /submit ─────────────────────────────────────────────
app.post('/submit', async (req, res) => {
  try {
    const {
      date, insured, insType, product,
      incident, amount, turnaround, broker, caseReview,
      openid,
    } = req.body;

    const issueNo = await getNextIssueNo();
    const ts = Date.now();
    const result = await db.collection('submissions').add({
      date, issueNo, insured, insType, product,
      incident, amount, turnaround, broker, caseReview,
      openid: openid || '', posterUrl: '', docUrl: '',
      timestamp: ts, createdAt: new Date().toISOString(),
    });

    res.json({ success: true, id: result.id, issueNo });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// ── GET /list ─────────────────────────────────────────────────
app.get('/list', async (req, res) => {
  if (req.query.password !== ADMIN_PASS) {
    return res.status(401).json({ success: false, error: '密码错误' });
  }
  try {
    const page     = parseInt(req.query.page || '1', 10);
    const skip     = (page - 1) * PAGE_SIZE;
    const countRes = await db.collection('submissions').count();
    const listRes  = await db.collection('submissions')
      .orderBy('timestamp', 'desc').skip(skip).limit(PAGE_SIZE).get();
    res.json({
      success: true, total: countRes.total,
      page, pageSize: PAGE_SIZE, data: listRes.data,
    });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// ── POST /delete ─────────────────────────────────────────────
app.post('/delete', async (req, res) => {
  if (req.body.password !== ADMIN_PASS) {
    return res.status(401).json({ success: false, error: '密码错误' });
  }
  try {
    const { ids } = req.body; // string or array of strings
    if (!ids) return res.status(400).json({ success: false, error: '缺少 ids 参数' });
    const idList = Array.isArray(ids) ? ids : [ids];
    const _ = db.command;
    const result = await db.collection('submissions').where({ _id: _.in(idList) }).remove();
    res.json({ success: true, deleted: result.deleted });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// ── GET /export ──────────────────────────────────────────────
app.get('/export', async (req, res) => {
  if (req.query.password !== ADMIN_PASS) {
    return res.status(401).json({ success: false, error: '密码错误' });
  }
  try {
    // Fetch all records (CloudBase limit is 1000 per query)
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

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=submissions.xlsx');
    res.send(buf);
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// ── POST /delete-all ─────────────────────────────────────────
app.post('/delete-all', async (req, res) => {
  if (req.body.password !== ADMIN_PASS) {
    return res.status(401).json({ success: false, error: '密码错误' });
  }
  try {
    const _ = db.command;
    const result = await db.collection('submissions').where({ _id: _.exists(true) }).remove();
    res.json({ success: true, deleted: result.deleted });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

app.listen(9000, () => console.log('Server running on port 9000'));
