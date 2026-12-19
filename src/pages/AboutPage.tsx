import {
  BookOpen,
  ExternalLink,
  Github,
  Info,
  Layers,
  MessageSquare,
  Send,
  ShieldCheck,
} from 'lucide-react'
import { useQuiz } from '../context/QuizContext'

const STUDY_NOTES_REFS = [
  {
    title: '【考研经验帖】从专业倒数到跨考上岸（附 830 + 727 及遗传学名词解释整理）',
    author: 'dudududu',
    note: '参考其分享的遗传学复习脉络与重点概念整理，用于高频考点梳理与交叉核对。',
    url: 'https://www.cc98.org/topic/5850633',
  },
  {
    title: '23 生科院遗传学上岸经验（727 细胞生物学含遗传 20% 与 830 生化）',
    author: '大麦Barley',
    note: '参考其整理的 727 遗传学部分备考脉络与真题规律。',
    url: 'https://www.cc98.org/topic/5569927',
  },
]

const UNDERGRAD_EXAM_REFS = [
  { term: '2023-2024 秋冬', author: 'Exon', url: 'https://www.cc98.org/topic/5798277' },
  { term: '2022-2023 秋冬', author: '弹簧振子', url: 'https://www.cc98.org/topic/5507701' },
  { term: '2020-2021 秋冬', author: '010101', url: 'https://www.cc98.org/topic/5027050' },
  { term: '2019-2020 秋冬', author: 'botu', url: 'https://www.cc98.org/topic/4899949' },
  { term: '2018-2019 秋冬', author: 'nanvir', url: 'https://www.cc98.org/topic/4820453' },
  { term: '2017-2018 秋冬', author: '陶唐', url: 'https://www.cc98.org/topic/4749184' },
]

const GRAD_EXAM_REFS = [
  { term: '2025 考研 727', author: 'Ayaka', url: 'https://www.cc98.org/topic/6071840' },
  { term: '2024 考研 727', author: 'RuBP', url: 'https://www.cc98.org/topic/5783778' },
  { term: '2023 考研 727', author: 'n_account', url: 'https://www.cc98.org/topic/5499023' },
  { term: '2023 考研 727', author: 'MC在逃汉堡', url: 'https://www.cc98.org/topic/5512237' },
]

export function AboutPage() {
  const { questionBank, scientistBank } = useQuiz()
  const examScientistCount = scientistBank.items.filter((item) => item.tier === 'exam').length
  const textbookScientistCount = scientistBank.items.length - examScientistCount
  const totalExamRefs = UNDERGRAD_EXAM_REFS.length + GRAD_EXAM_REFS.length

  return (
    <div className="stack-lg">
      <section className="dashboard-header">
        <div className="dashboard-title">
          <h1>关于 ZJU 遗传学题库</h1>
          <p>
            面向浙江大学《遗传学及实验》期末复习的开源刷题与速记工具，整合配套练习卷、科学家配伍与历年回忆卷线索。
          </p>
        </div>

        <div className="quick-actions">
          <a
            className="btn btn-secondary"
            href="https://github.com/DeeJ6126/ZJU_Genetic_Tests"
            rel="noreferrer"
            target="_blank"
          >
            <Github size={14} />
            <span>查看源码仓库</span>
          </a>
        </div>
      </section>

      <section className="surface about-section">
        <div className="about-section-head">
          <Layers size={15} />
          <h2>题库结构与使用说明</h2>
        </div>

        <div className="about-grid">
          <div className="about-item">
            <strong>选择题库（{questionBank.totalQuestions} 题）</strong>
            <p>
              源自学在浙大配套练习卷，将原 {questionBank.rawTotalQuestions} 题中 #71–80、#91–100 与 #1–10
              完全重复项合并去重，并保留原题号标注；共含 {questionBank.singleCount} 道单选与{' '}
              {questionBank.multipleCount} 道多选，按 {questionBank.chapters.length} 讲归类并补全核心考点与逐项解析。
            </p>
          </div>
          <div className="about-item">
            <strong>科学家配伍（{scientistBank.items.length} 位）</strong>
            <p>
              涵盖近 3 年期末必考 {examScientistCount} 位与教材拓展 {textbookScientistCount}{' '}
              位科学家及其核心贡献，支持 5/10 题分组连线、键盘直配与遮挡速记表。
            </p>
          </div>
          <div className="about-item">
            <strong>全程键盘与模拟考</strong>
            <p>
              支持方向键、数字键与字母键连续作答，提供 20/50/150
              题限时模拟考、错题本、星标收藏、单题笔记与全文检索背题。
            </p>
          </div>
          <div className="about-item">
            <strong>本地存储与隐私</strong>
            <p>
              全部刷题记录、错题本、收藏、单题笔记与科学家掌握状态均仅保存在本地浏览器 localStorage
              中，不上传任何服务器，可通过顶栏备份按钮导入导出 JSON。
            </p>
          </div>
        </div>
      </section>

      <section className="surface about-section">
        <div className="about-section-head">
          <BookOpen size={15} />
          <h2>题目与学习资料来源</h2>
        </div>

        <p className="about-lead">
          本题库选择题原题整理自学在浙大《遗传学及实验》第四版教材配套选择题练习卷，解析与科学家配伍主要参照《遗传学》（刘祖洞第四版）及课程
          15 讲讲义核校；同时参考了下列 CC98
          论坛热心学长学姐公开分享的经验帖与复习脉络。感谢各位原作者的无私分享（仅供学习交流，严禁商用）：
        </p>

        <div className="ref-list">
          {STUDY_NOTES_REFS.map((ref) => (
            <a
              className="ref-card"
              href={ref.url}
              key={ref.url}
              rel="noreferrer"
              target="_blank"
            >
              <div className="ref-card-main">
                <div className="ref-card-title">
                  <strong>{ref.title}</strong>
                  <span className="tag">作者：{ref.author}</span>
                </div>
                <p>{ref.note}</p>
              </div>
              <span className="ref-card-link mono">
                <span>CC98</span>
                <ExternalLink size={12} />
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="surface about-section">
        <div className="about-section-head">
          <Info size={15} />
          <h2>历年回忆卷原帖索引（共 {totalExamRefs} 贴）</h2>
        </div>

        <p className="about-lead">
          以下为高频考点归纳与科学家配伍出题年份所参考的 CC98 原帖链接（校内网或 WebVPN 访问）：
        </p>

        <h3 className="about-subhead">本科期末回忆卷（{UNDERGRAD_EXAM_REFS.length} 贴）</h3>
        <div className="exam-ref-grid">
          {UNDERGRAD_EXAM_REFS.map((item) => (
            <a
              className="exam-ref-chip"
              href={item.url}
              key={item.url}
              rel="noreferrer"
              target="_blank"
            >
              <span className="mono" style={{ fontWeight: 500, color: 'var(--ink)' }}>
                {item.term}
              </span>
              <span style={{ color: 'var(--ink-muted)' }}>{item.author}</span>
              <ExternalLink size={11} style={{ color: 'var(--accent)', marginLeft: 'auto' }} />
            </a>
          ))}
        </div>

        <h3 className="about-subhead">
          生科院 727 考研回忆卷参考（含遗传学 20%，{GRAD_EXAM_REFS.length} 贴）
        </h3>
        <div className="exam-ref-grid">
          {GRAD_EXAM_REFS.map((item) => (
            <a
              className="exam-ref-chip"
              href={item.url}
              key={item.url}
              rel="noreferrer"
              target="_blank"
            >
              <span className="mono" style={{ fontWeight: 500, color: 'var(--ink)' }}>
                {item.term}
              </span>
              <span style={{ color: 'var(--ink-muted)' }}>{item.author}</span>
              <ExternalLink size={11} style={{ color: 'var(--accent)', marginLeft: 'auto' }} />
            </a>
          ))}
        </div>
      </section>

      <section className="surface about-section">
        <div className="about-section-head">
          <ShieldCheck size={15} />
          <h2>免责声明、版权与侵权处理</h2>
        </div>

        <ul className="disclaimer-list">
          <li>
            <strong>非盈利与学习用途：</strong>
            本项目为个人开源整理的非盈利学习辅助工具，仅限在校师生学习交流与复习自测使用，严禁用于任何形式的商业盈利、付费分发或二次售卖。
          </li>
          <li>
            <strong>内容免责：</strong>
            题目解析、考点分类与科学家配伍内容均基于练习卷、公开经验帖与教材资料人工整理核校，难免存在疏漏或口径差异，具体要求请以任课教师当学期授课内容及正版教材为准。
          </li>
          <li>
            <strong>版权与侵权处理：</strong>
            本站不存储、不分发受版权保护的教材电子书、课程课件或试卷原件，所引用的回忆帖与复习资料版权归原作者及对应平台所有。如本站任何内容存在无意侵权，或原作者不希望作品被引用与收录，请通过下方联系方式或
            GitHub Issue 告知，核实后将在第一时间修改或删除。
          </li>
        </ul>
      </section>

      <section className="surface about-section">
        <div className="about-section-head">
          <MessageSquare size={15} />
          <h2>联系作者与反馈纠错</h2>
        </div>

        <p className="about-lead">
          如发现错别字、答案偏差、重复题漏并、新卷补充需求，或涉及版权与下架事宜，欢迎通过以下方式联系：
        </p>

        <div className="contact-grid">
          <div className="contact-card">
            <span className="contact-card-label">
              <MessageSquare size={13} />
              <span>微信</span>
            </span>
            <span className="contact-card-value mono">DeeJ6126</span>
          </div>

          <div className="contact-card">
            <span className="contact-card-label">
              <Send size={13} />
              <span>钉钉号</span>
            </span>
            <span className="contact-card-value mono">1kw_1kjaz7e9rd</span>
          </div>

          <a
            className="contact-card"
            href="https://github.com/DeeJ6126/ZJU_Genetic_Tests/issues"
            rel="noreferrer"
            target="_blank"
          >
            <span className="contact-card-label">
              <Github size={13} />
              <span>GitHub Issues</span>
            </span>
            <span className="contact-card-value mono">
              <span>DeeJ6126/ZJU_Genetic_Tests</span>
              <ExternalLink size={12} />
            </span>
          </a>
        </div>
      </section>
    </div>
  )
}
