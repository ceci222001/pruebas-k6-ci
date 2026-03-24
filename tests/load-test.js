import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';

const postsDuration = new Trend('posts_duration');
const usersDuration = new Trend('users_duration');
const errorRate = new Rate('error_rate');

export const options = {
  stages: [
    { duration: '30s', target: 5  },
    { duration: '1m',  target: 10 },
    { duration: '30s', target: 0  },
  ],
  thresholds: {
    http_req_duration: ['p(95)<2000'],
    error_rate:        ['rate<0.05'],
  },
};

const BASE_URL = 'https://jsonplaceholder.typicode.com';

export default function () {

  const postsRes = http.get(`${BASE_URL}/posts`);
  postsDuration.add(postsRes.timings.duration);

  check(postsRes, {
    'posts: status 200':      (r) => r.status === 200,
    'posts: tiene contenido': (r) => r.body.length > 0,
    'posts: tiempo < 2000ms': (r) => r.timings.duration < 2000,
  });

  errorRate.add(postsRes.status !== 200);
  sleep(1);

  const usersRes = http.get(`${BASE_URL}/users/1`);
  usersDuration.add(usersRes.timings.duration);

  check(usersRes, {
    'users: status 200':      (r) => r.status === 200,
    'users: contiene nombre': (r) => JSON.parse(r.body).name !== undefined,
    'users: tiempo < 1500ms': (r) => r.timings.duration < 1500,
  });

  errorRate.add(usersRes.status !== 200);
  sleep(1);
}
