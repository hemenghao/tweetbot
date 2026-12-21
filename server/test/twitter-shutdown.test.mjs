import { test } from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';

test('a discontinued live provider must not supply sample accounts or tweets', async (t) => {
  const original = axios.defaults.adapter;
  const { config } = await import('../dist/config.js');
  const { twitterApiKey, twitterMockEnabled } = config;
  t.after(() => {
    axios.defaults.adapter = original;
    Object.assign(config, { twitterApiKey, twitterMockEnabled });
  });

  let status = 410;
  let code = 'service_discontinued';
  let calls = 0;
  axios.defaults.adapter = async (request) => {
    calls++;
    const response = { status, data: { code } };
    throw new axios.AxiosError('test response', 'ERR_BAD_REQUEST', request, null, response);
  };
  config.twitterApiKey = 'offline';
  config.twitterMockEnabled = false;
  const { fetchFollowingByHandle, fetchRecentTweetsForUser } = await import('../dist/services/twitterService.js');
  const followings = () => fetchFollowingByHandle('InfoEchoes');
  const tweets = () => fetchRecentTweetsForUser('InfoEchoes');

  assert.deepEqual(await followings(), []);
  assert.deepEqual(await tweets(), []);
  assert.equal(calls, 2);

  status = 503;
  assert.ok((await tweets()).length > 0);
  status = 410;
  code = 'gone';
  assert.ok((await followings()).length > 0);

  config.twitterMockEnabled = true;
  assert.ok((await followings()).length > 0);
  assert.ok((await tweets()).length > 0);
  config.twitterMockEnabled = false;
  config.twitterApiKey = '';
  assert.ok((await tweets()).length > 0);
  assert.equal(calls, 4);
});
