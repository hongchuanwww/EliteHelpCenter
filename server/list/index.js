'use strict';

const tcb = require('@cloudbase/node-sdk');

const TCB_ENV      = 'elite-server-9ga8wej6a3b762ad';
const ADMIN_PASS   = 'admin123';
const PAGE_SIZE    = 20;

const app = tcb.init({ env: TCB_ENV });
const db  = app.database();

exports.main_handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,x-admin-password',
  };

  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  // Password check — from query string or header
  const qs       = event.queryStringParameters || {};
  const reqPass  = qs.password || (event.headers && event.headers['x-admin-password']) || '';
  if (reqPass !== ADMIN_PASS) {
    return {
      statusCode: 401,
      headers,
      body: JSON.stringify({ success: false, error: '密码错误' }),
    };
  }

  try {
    const page   = parseInt(qs.page || '1', 10);
    const skip   = (page - 1) * PAGE_SIZE;

    const countRes = await db.collection('submissions').count();
    const total    = countRes.total;

    const listRes  = await db.collection('submissions')
      .orderBy('timestamp', 'desc')
      .skip(skip)
      .limit(PAGE_SIZE)
      .get();

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        total,
        page,
        pageSize: PAGE_SIZE,
        data: listRes.data,
      }),
    };
  } catch (e) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ success: false, error: e.message }),
    };
  }
};
