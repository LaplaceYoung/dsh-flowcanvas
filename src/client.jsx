import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FenceCodeBlock, FenceMathBlock, MarkdownDelegateProvider, MarkdownText } from '@deepseek-ai/dsh-client-ui-primitives';
import { Circuit, converterCircuit } from './stem/circuit.jsx';
import { Plot } from './stem/plot.jsx';
import { converter, numberLabel } from './stem/models.mjs';
import figureCss from './stem/style.css';
import { conversationRows, parseSheet } from './sheet.mjs';
import { applyVersion, currentVersion, indexObjects, objectFence, objectQuote, parseObject, undoVersion } from './objects.mjs';
import { Widget } from './widget.jsx';
import { Lab } from './lab.jsx';
import { DataPlot, DataPlotFence } from './data-plot.jsx';
import { dataPlotFence } from './data-plot.mjs';
import { DataTable } from './data-table.jsx';
import { DerivationFence } from './derivation.jsx';
import { derivationFence } from './derivation.mjs';
import { Form } from './form.jsx';
import { parseForm } from './form.mjs';
import { TikzFigure } from './tikz.jsx';
import { parseLab } from './lab.mjs';
import { RevisionComparison, RevisionSummary } from './comparison.jsx';
import { Workspace } from './workspace.jsx';
import { ObjectDirectory, RevisionDiff, VersionHistory } from './history.jsx';
import { groupVersions } from './history.mjs';
import { earlierReading, readingBatch, splitReading } from './reading.mjs';
import { MessageSearch } from './reading.jsx';
import { Progress } from './progress.jsx';
import { progressFence } from './progress.mjs';
import { SurfaceFence } from './surface.jsx';
import { surfaceFence } from './surface.mjs';
import { arrangePanes, closePane, createGroup, createLink, linkQuote, movePanes, openPane, readWorkspace, removeGroup, removeLink, saveWorkspace, setObjectValue } from './workspace.mjs';
import canvasCss from './canvas.css';

const slot = 'conversation.view';
const fenceSlot = 'conversation.chat.markdown.fence';
const identity = value => value;
export const inject = ['slots', 'sessions', 'locale'];

const dictionaries = {
  en: {
    tab: 'Canvas', user: 'You', empty: 'Send a message to start.', older: 'Load earlier messages',
    showEarlier: 'Show {count} earlier loaded messages',
    latestMessages: 'Go to latest message',
    findMessages: 'Find in messages', searchLoaded: 'Search loaded messages', assistant: 'Assistant', noMessagesMatched: 'No matching messages.',
    copy: 'Copy', copied: 'Copied', footnotes: 'Footnotes', duty: 'Duty cycle', cursor: 'Cursor',
    time: 'Time (µs)', schematic: 'Circuit', pwm: 'PWM', current: 'Inductor current',
    ask: 'Ask about this figure', drafted: 'Added to your draft.', tryAgain: 'Click the composer and try again.',
    boundary: 'The current reaches zero. This operating point is outside the continuous-conduction model.',
    error: 'Canvas could not render', pending: 'Preparing the interactive layout…',
    switchOff: 'Inductor current at switch-off', fitWidth: 'Fit preview width', selectElement: 'Reference an element',
    cancel: 'Cancel selection', selectHint: 'Click an outlined element, or use Tab and Enter in the preview.',
    workspace: 'Workspace', hideWorkspace: 'Hide workspace', emptyWorkspace: 'Open an object from the conversation.',
    zoomOut: 'Zoom out', zoomIn: 'Zoom in', resetView: 'Reset workspace view', locatePane: 'Locate object',
    fitPanes: 'Fit objects', movePane: 'Drag, or use arrow keys to move', closePane: 'Close object',
    organize: 'Organize objects', workspaceObjects: 'Workspace objects', fitSelection: 'Fit selection', clearSelection: 'Clear selection',
    alignLeft: 'Align left', alignTop: 'Align top', arrangeRow: 'Arrange in a row', arrangeColumn: 'Arrange in a column',
    groupName: 'Group name', saveGroup: 'Save group', savedGroups: 'Saved groups', removeGroup: 'Remove group',
    connections: 'Connections', connectionLabel: 'Connection label', removeConnection: 'Remove connection',
    selectPair: 'Select exactly two objects under Organize objects. The first one is the source.',
    connectObjects: 'Connect objects', referenceConnection: 'Reference connection', reverseConnection: 'Reverse direction',
    connectionSource: 'Source message', connectionTarget: 'Target message',
    objectDirectory: 'Objects in this conversation', filterObjects: 'Filter by title or address', noMatchingObjects: 'No matching objects.',
    versionHistory: 'Version history', downloadHistory: 'Download version record (JSON)',
    showChanges: 'Show exact changes', hideChanges: 'Hide exact changes', identicalChanges: 'There are no changes.',
    diffLimit: 'This change is too large to compare here. Download the version record to see both versions.',
    progressTitle: 'Progress', progressSource: 'View event record',
    progressStatus: { pending: 'Waiting for events', running: 'In progress', finished: 'Completed', paused: 'Paused', failed: 'Failed', incomplete: 'No completion event' },
    progressLimit: 'Event record exceeds the display limit.', progressError: 'Unsupported or invalid event on line',
    stepDone: 'Done', stepRunning: 'In progress', stepIncomplete: 'Incomplete',
    surfaceAction: 'Surface action', surfaceError: 'This component layout could not be displayed.',
    surfaceMissingValue: 'This action needs a value that is missing.',
    open: 'Open beside text', compare: 'Copy for comparison', comparison: 'Comparison', source: 'Back to source',
    original: 'Original', revision: 'Revision', applyVersion: 'Apply version', undoVersion: 'Undo version', applied: 'Current version',
    showComparison: 'Compare versions', hideComparison: 'Hide comparison',
    baseVersion: 'Base version', candidateVersion: 'Candidate', previewWidth: 'Preview width',
    copyToWorkspace: 'Copy to workspace',
    maxWidth: 'Applies at widths up to', verticalPadding: 'Vertical padding',
    stale: 'This candidate is based on a different version from the one currently applied.',
    duplicate: 'Two canvas objects use the same key in this answer.',
    missingBase: 'Load the source message to resolve this version.',
    badTarget: 'This revision does not match a supported element in its base version.',
    objectError: 'Check the canvas-object source.', missingObject: 'Load the message that contains this object.',
    unavailableStorage: 'Workspace changes could not be saved on this device.',
    resetLab: 'Reset inputs', undefinedLab: 'Undefined', labOperatingPoint: 'Current input',
    labPlotDomain: 'The result is undefined for part of this sweep.',
    plotSample: 'Selected sample', plotData: 'Show source data', plotSeries: 'Series',
    plotUncertainty: 'Uncertainty (±)', plotMissing: 'No sample', plotReference: 'Reference this sample',
    plotError: 'Could not display this plot.',
    plotLogScale: 'log scale', derivationSteps: 'Derivation steps', derivationStep: 'Derivation step',
    derivationCheckpoint: 'Go to checkpoint',
    derivationReference: 'Reference this step', derivationFull: 'Read the full derivation',
    derivationError: 'Could not display this derivation.',
    formLabel: 'Form', formHint: 'Actions add the form values to your draft.',
    formInvalid: 'Check the required fields and allowed ranges.',
    tikzFigure: 'TeX figure', tikzCompiling: 'Preparing the TeX figure…', tikzSource: 'TeX source',
    tikzError: 'Could not render the TeX figure.', tikzRetry: 'Try again', tikzDownload: 'Download SVG',
    tikzRevision: 'Replacement TeX source', tikzApplyHint: 'Open the comparison and wait for the candidate figure to render before applying it.',
  },
  zh: {
    tab: '画布', user: '你', empty: '发送消息开始。', older: '加载更早的消息',
    showEarlier: '展开较早的 {count} 条已加载消息',
    latestMessages: '跳到最新消息',
    findMessages: '查找消息', searchLoaded: '搜索已加载消息', assistant: '助手', noMessagesMatched: '没有匹配的消息。',
    copy: '复制', copied: '已复制', footnotes: '脚注', duty: '占空比', cursor: '游标',
    time: '时间（µs）', schematic: '电路', pwm: 'PWM', current: '电感电流',
    ask: '针对这张图追问', drafted: '已加入输入栏草稿。', tryAgain: '点击输入栏后重试。',
    boundary: '电流达到零，当前工作点超出连续导通模型的适用范围。',
    error: '画布无法渲染', pending: '正在准备互动排版…',
    switchOff: '关断时的电感电流', fitWidth: '适应预览宽度', selectElement: '引用组件元素',
    cancel: '取消点选', selectHint: '点击预览里可高亮的元素，或用 Tab 和 Enter 选中。',
    workspace: '工作区', hideWorkspace: '隐藏工作区', emptyWorkspace: '从正文展开一个对象。',
    zoomOut: '缩小', zoomIn: '放大', resetView: '重置画布视角', locatePane: '定位对象',
    fitPanes: '查看全部对象', movePane: '拖动或用方向键移动', closePane: '关闭对象',
    organize: '整理对象', workspaceObjects: '工作区对象', fitSelection: '查看所选对象', clearSelection: '取消多选',
    alignLeft: '左对齐', alignTop: '顶端对齐', arrangeRow: '排成一行', arrangeColumn: '排成一列',
    groupName: '分组名称', saveGroup: '保存分组', savedGroups: '已保存的分组', removeGroup: '移除分组',
    connections: '连接', connectionLabel: '连接名称', removeConnection: '移除连接',
    selectPair: '在「整理对象」中依次选中两个对象。第一个是起点。',
    connectObjects: '连接对象', referenceConnection: '引用连接', reverseConnection: '交换方向',
    connectionSource: '起点原文', connectionTarget: '终点原文',
    objectDirectory: '会话对象目录', filterObjects: '按标题或地址筛选', noMatchingObjects: '没有匹配的对象',
    versionHistory: '版本历史', downloadHistory: '下载版本记录（JSON）',
    showChanges: '查看具体改动', hideChanges: '收起具体改动', identicalChanges: '内容相同',
    diffLimit: '改动过多，无法在这里比较。下载版本记录可查看两版内容',
    progressTitle: '进度', progressSource: '查看事件记录',
    progressStatus: { pending: '等待事件', running: '进行中', finished: '已完成', paused: '已暂停', failed: '失败', incomplete: '缺少结束事件' },
    progressLimit: '事件记录超出显示上限', progressError: '无效或不受支持的事件，行号',
    stepDone: '已完成', stepRunning: '进行中', stepIncomplete: '未完成',
    surfaceAction: '组件操作', surfaceError: '无法显示这组组件。',
    surfaceMissingValue: '此操作所需的值缺失。',
    open: '在旁边展开', compare: '复制为对照', comparison: '对照', source: '返回原文',
    original: '原版', revision: '修改版', applyVersion: '应用此版本', undoVersion: '撤销应用', applied: '当前版本',
    showComparison: '查看版本对比', hideComparison: '收起版本对比',
    baseVersion: '基版', candidateVersion: '候选版', previewWidth: '预览宽度',
    copyToWorkspace: '复制到工作区',
    maxWidth: '最大生效宽度', verticalPadding: '上下内边距',
    stale: '此候选的基版与当前应用的版本不同。',
    duplicate: '这条回答中有两个画布对象使用同一个键。',
    missingBase: '请加载包含基版的原文。',
    badTarget: '修改目标与基版中的可编辑元素不匹配。',
    objectError: '请检查 canvas-object 源码。', missingObject: '请加载包含此对象的消息。',
    unavailableStorage: '此设备未能保存工作区变更。',
    resetLab: '重置参数', undefinedLab: '未定义', labOperatingPoint: '当前输入',
    labPlotDomain: '扫描范围内有些取值的结果未定义。',
    plotSample: '所选采样点', plotData: '查看原始数据', plotSeries: '数据系列',
    plotUncertainty: '不确定度（±）', plotMissing: '无采样', plotReference: '引用此采样点',
    plotError: '无法显示此数据图',
    plotLogScale: '对数刻度', derivationSteps: '推导步骤', derivationStep: '推导步骤',
    derivationCheckpoint: '跳到本步观察点',
    derivationReference: '引用这一步', derivationFull: '查看完整推导',
    derivationError: '无法显示此推导',
    tikzFigure: 'TeX 图形', tikzCompiling: '正在准备 TeX 图形…', tikzSource: 'TeX 源码',
    formLabel: '表单', formHint: '操作会将表单值加入草稿', formInvalid: '请检查必填项和数值范围',
    tikzError: '无法渲染 TeX 图形。', tikzRetry: '重试', tikzDownload: '下载 SVG',
    tikzRevision: '替换 TeX 源码', tikzApplyHint: '展开对比，等候选图形渲染成功后再应用。',
  },
};

function labelsFor(words) {
  return { code: { copyLabel: words.copy, copiedLabel: words.copied }, footnotes: words.footnotes };
}

function PowerLab({ spec, words, labels, inputActions, values, onValue, onSelect }) {
  const [localDuty, setLocalDuty] = useState(spec.duty);
  const duty = typeof values?.duty === 'number' ? Math.min(.9, Math.max(.05, values.duty)) : localDuty;
  const [notice, setNotice] = useState('');
  const result = converter(spec, duty);
  const pct = numberLabel(duty * 100);
  const out = numberLabel(result.outputVolt);
  const ripple = numberLabel(result.ripple);
  const inMicroseconds = points => points.map(([time, value]) => [time * 1e6, value]);
  const equation = spec.type === 'buck'
    ? String.raw`$$ V_{\mathrm{out}} = D V_{\mathrm{in}} = ${out}\,\mathrm V $$`
    : String.raw`$$ V_{\mathrm{out}} = \frac{V_{\mathrm{in}}}{1-D} = ${out}\,\mathrm V $$`;
  function ask() {
    const prompt = words === dictionaries.zh
      ? String.raw`请解释「${spec.title ?? spec.type}」中电感电流在开关关断后为什么改变斜率。当前工况：占空比 ${pct}%，输入 ${spec.inputVolt} V，开关频率 ${spec.switchingHz} Hz，电感 ${spec.inductanceHenry} H，负载 ${spec.loadOhm} Ω。`
      : String.raw`Why does the inductor current slope change at switch-off in ${spec.title ?? spec.type}? Current setup: duty cycle ${pct}%, input ${spec.inputVolt} V, switching frequency ${spec.switchingHz} Hz, inductance ${spec.inductanceHenry} H, and load ${spec.loadOhm} Ω.`;
    const span = inputActions.captureInsertion();
    const inserted = inputActions.insertText((span.end ? '\n' : '') + prompt, { ...span, start: span.end });
    setNotice(inserted ? words.drafted : words.tryAgain);
  }
  const [switchOff, peak] = result.current[1];
  const marker = onSelect && {
    name: words.switchOff, x: switchOff * 1e6, y: peak, onSelect: () => onSelect(
      'inductor-current/switch-off', words.switchOff + ' · ' + pct + '%', {
        'Switch-off time': numberLabel(switchOff * 1e6) + ' µs',
        'Inductor current': numberLabel(peak) + ' A',
        'Duty cycle': pct + '%', 'Input voltage': spec.inputVolt + ' V',
        'Switching frequency': spec.switchingHz + ' Hz', 'Inductance': spec.inductanceHenry + ' H',
        'Load resistance': spec.loadOhm + ' Ω', 'Conduction mode': 'continuous',
      }),
  };
  return <section className="stem-canvas-power stem-figure" aria-label={spec.title || spec.type}>
    {spec.title && <h3>{spec.title}</h3>}
    <label className="stem-slider">
      {words.duty}
      <input type="range" min=".05" max=".9" step=".001" value={duty} onChange={event => {
        const value = Number(event.currentTarget.value);
        if (onValue) onValue('duty', value);
        else setLocalDuty(value);
        setNotice('');
      }} />
      <output>{pct}%</output>
    </label>
    {result.continuous
      ? <><MarkdownText text={equation} labels={labels} />
        <p className="stem-readout"><span>ΔiL {ripple} A</span></p></>
      : <p role="status">{words.boundary}</p>}
    <div className="stem-canvas-grid">
      <div><Circuit spec={converterCircuit(spec.type)} title={words.schematic} /></div>
      <div>
        <Plot words={words} traces={[{ name: words.pwm, points: inMicroseconds(result.voltage) }]} x={words.time} y="PWM" cursor={false} />
        {result.continuous && <Plot words={words} traces={[{ name: 'iL', points: inMicroseconds(result.current) }]} x={words.time} y="iL (A)" marker={marker || undefined} />}
        {result.continuous && !onSelect && inputActions && <div className="stem-canvas-ask"><button type="button" onClick={ask}>{words.ask}</button>
          <span role="status">{notice}</span></div>}
      </div>
    </div>
  </section>;
}

function ObjectPreview({ version, values, onValue, inputActions, words, labels }) {
  const container = useRef(null);
  const [selecting, setSelecting] = useState(false);
  const [notice, setNotice] = useState('');
  const [localWidth, setLocalWidth] = useState(null);
  const configuredWidth = onValue ? values?.['@preview-width'] : localWidth;
  const width = Number.isInteger(configuredWidth) && configuredWidth >= 240 && configuredWidth <= 901 ? configuredWidth : null;
  function select(target, label, context) {
    const quote = objectQuote(version, target, label, context);
    const inserted = inputActions.insertQuote(quote.text, quote.summary);
    setNotice(inserted ? words.drafted : words.tryAgain);
    if (inserted) setSelecting(false);
  }
  if (version.renderer === 'power') return <>
    <PowerLab spec={version.props} {...{ values, onValue, words, labels }} onSelect={inputActions ? select : undefined} />
    {notice && <p className="stem-canvas-note" role="status">{notice}</p>}
  </>;
  if (version.renderer === 'tikz') return <>
    <TikzFigure code={version.props.source} description={version.summary} {...{ labels, words }}
      onReference={inputActions ? () => select('figure', words.tikzFigure, { 'TeX source': version.props.source }) : undefined} />
    {notice && <p className="stem-canvas-note" role="status">{notice}</p>}
  </>;
  function selectHtml(target, label, context) {
    const previewWidth = (width ?? Math.round(container.current?.clientWidth ?? 0)) + ' px';
    select(target, label + ' · ' + previewWidth, { 'Preview width': previewWidth, ...context });
  }
  return <>
    <div className="stem-canvas-actions">
      <button type="button" onClick={() => {
        const next = width ? false : 360;
        if (onValue) onValue('@preview-width', next);
        else setLocalWidth(next);
      }}>{width ? words.fitWidth : '360 px'}</button>
      {inputActions && <button type="button" aria-pressed={selecting}
        onClick={() => setSelecting(value => !value)}>{selecting ? words.cancel : words.selectElement}</button>}
    </div>
    {selecting && <p className="stem-canvas-note" role="status">{words.selectHint}</p>}
    <div ref={container} className="stem-canvas-preview">
      <Widget title={version.title} {...version.props} changes={version.changes} {...{ values, onValue, selecting, width }}
        onSelect={inputActions ? selectHtml : undefined} onCancel={() => setSelecting(false)} />
    </div>
    {notice && <p className="stem-canvas-note" role="status">{notice}</p>}
  </>;
}

function LabFence({ code, words, labels }) {
  const result = useMemo(() => {
    try { return { spec: parseLab(code) }; }
    catch (error) { return { error: error.message }; }
  }, [code]);
  return result.spec ? <Lab key={code} spec={result.spec} words={words} /> : <>
    <p role="status">{words.error} · {result.error}</p>
    <FenceCodeBlock lang="json" code={code} labels={labels.code} diff={false} />
  </>;
}

function FormFence({ code, words, labels, inputActions }) {
  const result = useMemo(() => {
    try { return { spec: parseForm(code) }; }
    catch (error) { return { error: error.message }; }
  }, [code]);
  return result.spec ? <Form key={code} spec={result.spec} {...{ words, inputActions }} /> : <>
    <p role="status">{words.error} · {result.error}</p>
    <FenceCodeBlock lang="json" code={code} labels={labels.code} diff={false} />
  </>;
}

function Sheet({ code, labels, words, inputActions }) {
  const result = useMemo(() => {
    try { return { sheet: parseSheet(code) }; }
    catch (error) { return { error: error.message }; }
  }, [code]);
  if (!result.sheet) return <>
    <p role="status">{words.error} · {result.error}</p>
    <FenceCodeBlock lang="json" code={code} labels={labels.code} diff={false} />
  </>;
  const leaf = (block, key) => {
    if (block.type === 'markdown') return <div key={key}><MarkdownText text={block.text} labels={labels} omitHtml /></div>;
    if (block.type === 'html') return <Widget key={key} {...block} />;
    if (block.type === 'table') return <DataTable key={key} {...block} />;
    if (block.type === 'plot') return <DataPlot key={key} spec={block} {...{ words, inputActions }} />;
    if (block.type === 'lab') return <Lab key={key} spec={block} words={words} />;
    if (block.type === 'form') return <Form key={key} spec={block} {...{ words, inputActions }} />;
    if (block.type === 'tikz') return <TikzFigure key={key + block.source} code={block.source} description={block.alt}
      {...{ labels, words, inputActions }} />;
    return <PowerLab key={key} spec={block.setup} {...{ labels, words, inputActions }} />;
  };
  function renderBlock(block, index) {
    switch (block.type) {
      case 'grid': return <div key={index} className="stem-canvas-grid">{block.columns.map((column, j) =>
        <div key={j}>{column.map(leaf)}</div>)}</div>;
      case 'pair': return <div key={index} className="stem-canvas-pair" data-visual-position={block.position}>
        <div className="stem-canvas-pair-prose"><MarkdownText text={block.text} labels={labels} omitHtml /></div>
        <div className="stem-canvas-pair-visual">{leaf(block.visual, 'visual')}</div>
      </div>;
      case 'disclosure': return <details key={index} className="stem-canvas-disclosure">
        <summary>{block.label}</summary>
        <div className="stem-canvas-disclosure-body">{block.blocks.map(leaf)}</div>
      </details>;
      default: return leaf(block, index);
    }
  }
  const { title, blocks } = result.sheet;
  const Container = title ? 'section' : 'div';
  return <Container className="stem-canvas-sheet" aria-label={title}>
    {title && <h2>{title}</h2>}
    {blocks.map(renderBlock)}
  </Container>;
}

function InlineSheet({ code, streaming, useStemLocale, inputActions }) {
  const words = useStemLocale(identity)?.startsWith('zh') ? dictionaries.zh : dictionaries.en;
  const labels = useMemo(() => labelsFor(words), [words]);
  if (streaming) return <p role="status">{words.pending}</p>;
  return <div className="stem-canvas-inline"><Sheet code={code} {...{ labels, words, inputActions }} /></div>;
}

function InlineLab({ code, streaming, useStemLocale }) {
  const words = useStemLocale(identity)?.startsWith('zh') ? dictionaries.zh : dictionaries.en;
  if (streaming) return <p role="status">{words.pending}</p>;
  return <div className="stem-canvas-inline"><LabFence code={code} words={words} labels={labelsFor(words)} /></div>;
}

function InlineDataPlot({ code, streaming, useStemLocale, inputActions }) {
  const words = useStemLocale(identity)?.startsWith('zh') ? dictionaries.zh : dictionaries.en;
  if (streaming) return <p role="status">{words.pending}</p>;
  return <div className="stem-canvas-inline"><DataPlotFence code={code} labels={labelsFor(words)} {...{ words, inputActions }} /></div>;
}

function InlineDerivation({ code, streaming, useStemLocale, inputActions }) {
  const words = useStemLocale(identity)?.startsWith('zh') ? dictionaries.zh : dictionaries.en;
  return <div className="stem-canvas-inline"><DerivationFence {...{ code, streaming, words, inputActions }}
    labels={labelsFor(words)} /></div>;
}

function InlineForm({ code, streaming, useStemLocale, inputActions }) {
  const words = useStemLocale(identity)?.startsWith('zh') ? dictionaries.zh : dictionaries.en;
  if (streaming) return <p role="status">{words.pending}</p>;
  return <div className="stem-canvas-inline"><FormFence code={code} labels={labelsFor(words)} {...{ words, inputActions }} /></div>;
}

function InlineTikz({ code, streaming, useStemLocale, inputActions }) {
  const words = useStemLocale(identity)?.startsWith('zh') ? dictionaries.zh : dictionaries.en;
  return streaming ? <p role="status">{words.tikzCompiling}</p>
    : <TikzFigure key={code} code={code} words={words} labels={labelsFor(words)} inputActions={inputActions} />;
}

function InlineObject({ code, streaming, useStemLocale }) {
  const words = useStemLocale(identity)?.startsWith('zh') ? dictionaries.zh : dictionaries.en;
  const labels = labelsFor(words);
  if (streaming) return <p role="status">{words.pending}</p>;
  try {
    const spec = parseObject(code);
    return <div className="stem-canvas-inline">{spec.op === 'create'
      ? <><p>{spec.summary}</p><ObjectPreview version={{ ...spec, changes: [] }} {...{ words, labels }} /></>
      : <p>{words.revision} · {spec.target} · {spec.base}</p>}</div>;
  } catch {
    return <><p role="status">{words.objectError}</p><FenceCodeBlock lang="json" code={code} labels={labels.code} diff={false} /></>;
  }
}

function InlineProgress({ code, streaming, useStemLocale }) {
  const words = useStemLocale(identity)?.startsWith('zh') ? dictionaries.zh : dictionaries.en;
  return <div className="stem-canvas-inline"><Progress {...{ code, streaming, words }} labels={labelsFor(words)} /></div>;
}

function InlineSurface({ code, streaming, useStemLocale, inputActions }) {
  const words = useStemLocale(identity)?.startsWith('zh') ? dictionaries.zh : dictionaries.en;
  return streaming ? <p role="status">{words.pending}</p>
    : <div className="stem-canvas-inline"><SurfaceFence {...{ code, inputActions, words }} labels={labelsFor(words)} /></div>;
}

const browserStorage = () => window.localStorage;

function CanvasSession({ useStemEvents, useStemLocale, loadOlder, inputActions, sessionId }) {
  const snapshot = useStemEvents(identity);
  const language = useStemLocale(identity);
  const words = language?.startsWith('zh') ? dictionaries.zh : dictionaries.en;
  const labels = useMemo(() => labelsFor(words), [words]);
  const rowCache = useRef(new WeakMap());
  const objectCache = useRef(new WeakMap());
  const rows = useMemo(() => conversationRows(snapshot.entries, rowCache.current), [snapshot]);
  const { versions, errors } = useMemo(() => indexObjects(rows, objectCache.current), [rows]);
  const objects = useMemo(() => groupVersions(versions), [versions]);
  const [state, setState] = useState(() => readWorkspace(browserStorage, sessionId));
  const [open, setOpen] = useState(() => state.panes.length > 0);
  const [focusedPane, setFocusedPane] = useState('');
  const [storageFailed, setStorageFailed] = useState(false);
  const frame = useRef(null);
  const prefix = useId();
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [readFrom, setReadFrom] = useState(null);
  const [historical, setHistorical] = useState(null);
  const pendingScroll = useRef(null);
  const ranges = useMemo(() => splitReading(rows, readFrom, historical), [rows, readFrom, historical]);
  useEffect(() => {
    if (readFrom === null && rows.length) setReadFrom(rows[Math.max(0, rows.length - readingBatch)].seq);
  }, [readFrom, rows]);
  useLayoutEffect(() => {
    if (!pendingScroll.current) return;
    const item = document.getElementById(pendingScroll.current);
    if (!item) return;
    pendingScroll.current = null;
    item.focus({ preventScroll: true });
    item.scrollIntoView({ block: 'center', inline: 'nearest' });
  }, [ranges]);
  useEffect(() => { setStorageFailed(!saveWorkspace(browserStorage, sessionId, state)); }, [state, sessionId]);
  const versionFor = object => currentVersion(versions, state, object);
  const paneItems = state.panes.map(pane => {
    const version = versions.get(pane.version ?? versionFor(pane.object));
    const label = pane.version
      ? [version?.title ?? pane.object, version?.base ? words.revision : words.original,
        words.comparison + ' ' + (Number(pane.id.slice(5)) + 1)].join(' · ')
      : version?.title ?? pane.object;
    return { ...pane, label, viewVersion: version?.id };
  });
  const anchor = id => prefix + 'object-' + id;
  const rowAnchor = seq => prefix + 'message-' + seq;
  function navigate(id, seq) {
    const source = document.getElementById(id);
    if (source) {
      source.focus({ preventScroll: true });
      source.scrollIntoView({ block: 'center', inline: 'nearest' });
      return;
    }
    if (rows.some(row => row.seq === seq)) {
      pendingScroll.current = id;
      setHistorical(seq);
    }
  }
  const jump = id => navigate(anchor(id), Number(id.split('/')[0]));
  function revealEarlier(start, previousEnd, recentRange, count) {
    const seq = earlierReading(rows, start, previousEnd, count);
    pendingScroll.current = rowAnchor(seq);
    if (recentRange) setReadFrom(seq);
    else setHistorical(seq);
  }
  function revealWorkspace(focusId) {
    setOpen(true);
    requestAnimationFrame(() => {
      const aside = frame.current?.querySelector('aside.stem-workspace');
      if (aside && getComputedStyle(aside).position === 'static') aside.scrollIntoView({ block: 'start', inline: 'nearest' });
      if (focusId) aside?.querySelector('[data-pane-id="' + CSS.escape(focusId) + '"] .stem-workspace-handle')?.focus({ preventScroll: true });
    });
  }
  function showPane(object, version, snapshot) {
    setState(current => openPane(current, object, version, snapshot));
    revealWorkspace();
  }
  function locateObject(id) {
    setState(current => openPane(current, id));
    setFocusedPane(id);
    revealWorkspace(id);
  }
  function preview(version, valueKey) {
    return <ObjectPreview key={version.id} values={state.values[valueKey]}
      onValue={(name, value) => setState(current => setObjectValue(current, valueKey, name, value))}
      {...{ version, inputActions, words, labels }} />;
  }
  function renderObject(fence, row) {
    if (fence.streaming || row.streaming) return <p role="status">{words.pending}</p>;
    let spec;
    try { spec = parseObject(fence.code); }
    catch {
      return <><p role="status">{words.objectError}</p>
        <FenceCodeBlock lang="json" code={fence.code} labels={labels.code} diff={false} /></>;
    }
    const id = row.seq + '/' + spec.key;
    const declared = versions.get(id);
    if (!declared) return <p role="status">{words[errors.get(id)] ?? words.objectError}</p>;
    if (declared.base) {
      const active = versionFor(declared.object);
      return <section className="stem-canvas-object" id={anchor(id)} tabIndex={-1}>
        <RevisionSummary version={declared} words={words} />
        <RevisionComparison key={declared.id} version={declared} base={versions.get(declared.base)}
          initialValues={state.values[declared.object]} {...{ words, labels }}
          copyToWorkspace={(versionId, snapshot) => showPane(declared.object, versionId, snapshot)}>
          {canApply => <><button type="button" onClick={() => jump(declared.object)}>{words.source}</button>
          {active === declared.base && <button type="button" disabled={!canApply}
            onClick={() => {
              setState(current => applyVersion(versions, current, id));
              document.getElementById(anchor(id))?.focus({ preventScroll: true });
            }}>{words.applyVersion}</button>}
          {active === declared.base && !canApply && <span className="stem-canvas-note">{words.tikzApplyHint}</span>}
          </>}
        </RevisionComparison>
        <RevisionDiff version={declared} base={versions.get(declared.base)} {...{ labels, words }} />
        <p className="stem-canvas-note" role="status">
          {active === id ? words.applied : active === declared.base ? '' : words.stale}
        </p>
      </section>;
    }
    const version = versions.get(versionFor(id));
    return <section className="stem-canvas-object" id={anchor(id)} tabIndex={-1} aria-label={version.title}>
      <h3>{version.title}</h3>
      {version.base && <p className="stem-canvas-note">{words.applied} · {version.id}</p>}
      {preview(version, id)}
      <div className="stem-canvas-actions">
        <button type="button" onClick={() => locateObject(id)}>
          {paneItems.some(pane => pane.id === id) ? words.locatePane : words.open}
        </button>
        <button type="button" onClick={() => showPane(id, version.id)}>{words.compare}</button>
        {version.base && <>
          <button type="button" onClick={() => jump(version.id)}>{words.revision}</button>
          <button type="button" onClick={() => {
            setState(current => undoVersion(versions, current, id));
            document.getElementById(anchor(id))?.focus({ preventScroll: true });
          }}>{words.undoVersion}</button>
        </>}
      </div>
      <VersionHistory history={objects.get(id)} active={version.id} {...{ jump, words }} />
    </section>;
  }
  function renderCode(fence, row) {
    if (fence.lang === 'math' && !fence.streaming) return <FenceMathBlock code={fence.code} />;
    if (fence.lang === derivationFence) return <DerivationFence {...fence} {...{ words, labels, inputActions }} />;
    if (fence.lang === progressFence) return <Progress {...fence} {...{ labels, words }} />;
    if (fence.lang === surfaceFence) return fence.streaming
      ? <p role="status">{words.pending}</p>
      : <SurfaceFence code={fence.code} {...{ inputActions, labels, words }} />;
    if (fence.lang === objectFence) return renderObject(fence, row);
    if (fence.lang === 'tikz') return fence.streaming
      ? <p role="status">{words.tikzCompiling}</p>
      : <TikzFigure key={fence.code} code={fence.code} {...{ labels, words, inputActions }} />;
    if (fence.lang === 'stem-lab') return fence.streaming
      ? <p role="status">{words.pending}</p>
      : <LabFence code={fence.code} {...{ labels, words }} />;
    if (fence.lang === dataPlotFence) return fence.streaming
      ? <p role="status">{words.pending}</p>
      : <DataPlotFence code={fence.code} {...{ labels, words, inputActions }} />;
    if (fence.lang === 'stem-form') return fence.streaming
      ? <p role="status">{words.pending}</p>
      : <FormFence code={fence.code} {...{ labels, words, inputActions }} />;
    if (fence.lang !== 'stem-sheet') return <FenceCodeBlock {...fence} labels={labels.code} diff={fence.lang === 'diff'} />;
    if (fence.streaming) return <p role="status">{words.pending}</p>;
    return <Sheet code={fence.code} {...{ labels, words, inputActions }} />;
  }
  async function previous() {
    setLoading(true);
    setLoadError('');
    try { await loadOlder(); }
    catch (error) { setLoadError(error.message); }
    finally { setLoading(false); }
  }
  return <div ref={frame} className="stem-canvas" data-stem-canvas>
    <div className={'stem-canvas-layout' + (open ? ' has-workspace' : '')}>
    <div className="stem-canvas-main">
    {!open && state.panes.length > 0 && <div className="stem-canvas-actions">
      <button type="button" onClick={() => revealWorkspace()}>{words.workspace}</button>
    </div>}
    {snapshot.hasMore && <button className="stem-canvas-older" type="button" onClick={previous} disabled={loading}>{words.older}</button>}
    {loadError && <p role="status">{loadError}</p>}
    {storageFailed && <p role="status">{words.unavailableStorage}</p>}
    {objects.size > 0 && <ObjectDirectory {...{ objects, jump, words }} panes={paneItems} showPane={locateObject} />}
    {rows.length > 0 && <MessageSearch rows={rows} jump={seq => navigate(rowAnchor(seq), seq)} words={words} />}
    {!rows.length && <p>{words.empty}</p>}
    {rows.length > readingBatch && <button className="stem-canvas-older" type="button"
      onClick={() => navigate(rowAnchor(rows.at(-1).seq), rows.at(-1).seq)}>{words.latestMessages}</button>}
    {ranges.flatMap(({ start, end }, index) => {
      const previousEnd = ranges[index - 1]?.end ?? 0;
      const recentRange = index === ranges.length - 1;
      const gap = start - previousEnd;
      const count = Math.min(gap, recentRange ? readingBatch : readingBatch / 2);
      return [
        gap > 0 && <button className="stem-canvas-older" type="button" key={'gap-' + index}
          onClick={() => revealEarlier(start, previousEnd, recentRange, count)}>
          {words.showEarlier.replace('{count}', count)}
        </button>,
        ...rows.slice(start, end).map(row => <article key={row.id} id={rowAnchor(row.seq)} tabIndex={-1} data-stem-role={row.role}>
          {row.role === 'user'
            ? <><span className="stem-canvas-author">{words.user}</span><MarkdownText text={row.text} labels={labels} omitHtml /></>
            : <MarkdownDelegateProvider renderCode={fence => renderCode(fence, row)}>
              <MarkdownText text={row.text} streaming={row.streaming} labels={labels} omitHtml />
            </MarkdownDelegateProvider>}
        </article>),
      ];
    })}
    </div>
    {open && <Workspace panes={paneItems} camera={state.camera} groups={state.groups} links={state.links}
      focusedId={focusedPane} setFocusedId={setFocusedPane} {...{ words }}
      hide={() => setOpen(false)}
      updateCamera={camera => setState(current => ({ ...current, camera }))}
      move={(ids, dx, dy) => setState(current => movePanes(current, ids, dx, dy))}
      arrange={(ids, arrangement, sizes) => setState(current => arrangePanes(current, ids, arrangement, sizes))}
      addGroup={(ids, title) => setState(current => createGroup(current, ids, title))}
      addLink={(from, to, title) => setState(current => createLink(current, from, to, title))}
      deleteLink={id => setState(current => removeLink(current, id))}
      openLinkEndpoint={id => {
        const version = paneItems.find(pane => pane.id === id)?.viewVersion;
        if (version) jump(version);
      }}
      referenceLink={inputActions && (link => {
        const endpoints = [link.from, link.to].map(id => versions.get(paneItems.find(pane => pane.id === id)?.viewVersion));
        if (endpoints.some(endpoint => !endpoint)) return words.missingObject;
        const quote = linkQuote(link, ...endpoints, words.referenceConnection);
        return inputActions.insertQuote(quote.text, quote.summary) ? words.drafted : words.tryAgain;
      })}
      deleteGroup={id => setState(current => removeGroup(current, id))}
      closePane={id => setState(current => closePane(current, id))}
      renderPane={pane => {
        const version = versions.get(pane.version ?? versionFor(pane.object));
        return <div className="stem-workspace-body">
          {version ? preview(version, pane.id) : <p role="status">{words.missingObject}</p>}
          {version && <div className="stem-canvas-actions">
            <button type="button" onClick={() => jump(pane.object)}>{words.source}</button>
            {version.base && <button type="button" onClick={() => jump(version.id)}>{words.revision}</button>}
          </div>}
        </div>;
      }} />}
    </div>
  </div>;
}

function ConversationCanvas(props) {
  return <CanvasSession key={props.sessionId} {...props} />;
}

export function apply(ctx) {
  ctx.effect(() => {
    const stylesheet = document.createElement('style');
    stylesheet.textContent = figureCss + '\n' + canvasCss;
    document.head.appendChild(stylesheet);
    return () => stylesheet.remove();
  });
  ctx.effect(() => ctx.locale.register('stem-canvas', dictionaries));
  const t = ctx.locale.bind('stem-canvas');
  const locale = {
    getSnapshot: () => ctx.locale.getSnapshot().active,
    subscribe: listener => ctx.locale.subscribe(listener),
  };
  ctx.slots.inject(fenceSlot, () => ctx.slots.register({
    name: fenceSlot, key: 'stem-sheet', id: 'stem-canvas/sheet',
    inject: () => ({ hooks: { stemLocale: locale } }),
  }, InlineSheet));
  ctx.slots.inject(fenceSlot, () => ctx.slots.register({
    name: fenceSlot, key: 'stem-lab', id: 'stem-canvas/lab',
    inject: () => ({ hooks: { stemLocale: locale } }),
  }, InlineLab));
  ctx.slots.inject(fenceSlot, () => ctx.slots.register({
    name: fenceSlot, key: dataPlotFence, id: 'stem-canvas/data-plot',
    inject: () => ({ hooks: { stemLocale: locale } }),
  }, InlineDataPlot));
  ctx.slots.inject(fenceSlot, () => ctx.slots.register({
    name: fenceSlot, key: derivationFence, id: 'stem-canvas/derivation',
    inject: () => ({ hooks: { stemLocale: locale } }),
  }, InlineDerivation));
  ctx.slots.inject(fenceSlot, () => ctx.slots.register({
    name: fenceSlot, key: 'stem-form', id: 'stem-canvas/form',
    inject: () => ({ hooks: { stemLocale: locale } }),
  }, InlineForm));
  ctx.slots.inject(fenceSlot, () => ctx.slots.register({
    name: fenceSlot, key: 'tikz', id: 'stem-canvas/tikz',
    inject: () => ({ hooks: { stemLocale: locale } }),
  }, InlineTikz));
  ctx.slots.inject(fenceSlot, () => ctx.slots.register({
    name: fenceSlot, key: objectFence, id: 'stem-canvas/object',
    inject: () => ({ hooks: { stemLocale: locale } }),
  }, InlineObject));
  ctx.slots.inject(fenceSlot, () => ctx.slots.register({
    name: fenceSlot, key: progressFence, id: 'stem-canvas/progress',
    inject: () => ({ hooks: { stemLocale: locale } }),
  }, InlineProgress));
  ctx.slots.inject(fenceSlot, () => ctx.slots.register({
    name: fenceSlot, key: surfaceFence, id: 'stem-canvas/surface',
    inject: () => ({ hooks: { stemLocale: locale } }),
  }, InlineSurface));
  ctx.slots.inject(slot, () => ctx.slots.register({
    name: slot, id: 'stem-canvas', order: 7, locale: 'stem-canvas', label: () => t('tab'),
    inject: sessionId => {
      const binding = ctx.sessions.binding(sessionId);
      return {
        sessionId,
        hooks: { stemEvents: binding.eventSource, stemLocale: locale },
        loadOlder: () => binding.session.loadOlder(),
      };
    },
  }, ConversationCanvas));
}
