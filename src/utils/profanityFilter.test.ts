import assert from 'node:assert/strict';
import test from 'node:test';
import {
  detectProfanity,
  FORUM_MESSAGE_MAX_LEN,
  sanitizeForumAuthorName,
  validateForumMessageInput,
} from './profanityFilter.ts';

test('detectProfanity catches abbreviated Vietnamese profanity (cc, clmm, dcm, vkl, dm)', () => {
  const badSamples = [
    'cc',
    'CLMM',
    'dcm shop ơi',
    'đcm bực mình',
    'dm làm ăn kiểu gì',
    'vkl thật sự',
    'vcl quá',
    'clgt??',
    'dkm',
    'đkmm',
    'cmm đi',
    'cmnr',
    'cái áo này nhìn vl',
    'sml luôn rồi',
  ];

  for (const sample of badSamples) {
    const result = detectProfanity(sample);
    assert.equal(result.hasProfanity, true, `Expected "${sample}" to be flagged`);
  }
});

test('detectProfanity catches obfuscated, punctuated, repeated, and space-split profanity', () => {
  const evasiveSamples = [
    'c.c',
    'd.c.m',
    'c-l-m-m',
    'c_l_m_m',
    'clmmmmmmm',
    'dcmmmm',
    'cccc',
    'c l m m',
    'd c m',
    'c c',
    'đ!t',
    'l0n',
    'địt mẹ',
    'óc chó',
    'súc vật',
    'vãi lồn',
    'cái cặc',
  ];

  for (const sample of evasiveSamples) {
    const result = detectProfanity(sample);
    assert.equal(result.hasProfanity, true, `Expected evasive "${sample}" to be flagged`);
  }
});

test('detectProfanity allows normal Vietnamese clothing and shopping messages without false positives', () => {
  const safeSamples = [
    'Shop ơi áo polo dệt kim cổ không cúc còn size lớn không ạ?',
    'Áo sơ mi Oxford rêu rừng mặc 1m72 65kg chọn size M hay L vậy?',
    'Shop còn size S M L XL cho áo thun boxy không?',
    'Chất liệu cotton compact mặc cực mát, cảm ơn shop nhiều!',
    'Mua 2 áo bất kỳ có được tặng mũ cao bồi đỏ đô và freeship không?',
    'Chúc mừng Giáng Sinh anh em trong shop Tiến Anh Quyết Chiến!',
    'Mình mới đặt cọc đơn hàng lúc sáng, nhờ shop kiểm tra giúp.',
    'Áo cũ mình mặc 1 năm vẫn đứng phom, đi làm hay đi chơi đều hợp.',
    'Check đơn giúp mình với, đủ số lượng rồi ạ.',
  ];

  for (const sample of safeSamples) {
    const result = detectProfanity(sample);
    assert.equal(
      result.hasProfanity,
      false,
      `Did not expect safe message "${sample}" to be flagged (matched: ${result.matchedTerm})`
    );
  }
});

test('validateForumMessageInput enforces length bounds and profanity blocking', () => {
  assert.ok(validateForumMessageInput('   '));
  assert.ok(validateForumMessageInput('a'.repeat(FORUM_MESSAGE_MAX_LEN + 1)));
  assert.ok(validateForumMessageInput('nói chuyện như cc'));
  assert.equal(validateForumMessageInput('Áo hoodie nỉ nặng màu xám chì đẹp quá!'), null);
});

test('sanitizeForumAuthorName clamps length and falls back cleanly', () => {
  assert.equal(sanitizeForumAuthorName('  '), 'Thành viên');
  assert.equal(sanitizeForumAuthorName('A'), 'A KH');
  assert.equal(sanitizeForumAuthorName('x'.repeat(100)).length, 80);
});
