/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion } from 'motion/react';
import ExcelJS from 'exceljs';
import * as XLSX from 'xlsx';
import { numbers, zodiacs, lotteryTypes, redNumbers, blueNumbers, greenNumbers, domesticZodiacs, wildZodiacs, maleZodiacs, femaleZodiacs, heavenZodiacs, earthZodiacs, luckyZodiacs, unluckyZodiacs, isSumOdd, isSumEven, fiveElements, metalZodiacs, woodZodiacs, waterZodiacs, fireZodiacs, earthZodiacs_Zodiac, redZodiacs, blueZodiacs, greenZodiacs, frontZodiacs, backZodiacs } from './constants';
import { STORAGE_KEYS, saveToStorage, loadFromStorage, getStorageKey } from './utils/storage';
import { parseBetInput, parseMultiLotteryInput, chineseToNumber, REGEX_SIX_ZODIAC, REGEX_FIVE_ZODIAC, REGEX_FOUR_ZODIAC, REGEX_MULTI_ZODIAC, REGEX_MULTI_ZODIAC_ADVANCED, REGEX_MULTI_ZODIAC_V2, REGEX_TUO_ZODIAC_V3, REGEX_NOT_IN, REGEX_EACH, REGEX_GENERIC, REGEX_BAO, REGEX_TE_XIAO, REGEX_PING, REGEX_TAIL, REGEX_MULTI_TAIL_ADVANCED, REGEX_MULTI_TAIL_V2, REGEX_MULTI_TAIL_V3, REGEX_FLAT_NUMBER, REGEX_TUO_ZODIAC, REGEX_HEAD_TAIL, REGEX_COMBINATION_WIN, REGEX_FIVE_ELEMENTS, REGEX_EXCLUSION } from './utils/betParser';
import { getZodiacFromNumber, formatNumber, checkIsWinner, calculateWinAmount, getWinningDetails, getWinningBreakdown } from './utils/winningCalculator';
import { BetOrder, ConfirmedBet, MultiZodiacBet, NotInBet, CombinationWinBet, TextParsedData, BatchImportEntry, WechatImportEntry, QuickPhrase, TextReplacement } from './types';
import { useAuth } from './context/AuthContext';
import { LoginRegister } from './components/LoginRegister';
import { AdminPanel } from './components/AdminPanel';
import { QuickPhrasePanel } from './components/QuickPhrasePanel';
import { TextReplacementPanel } from './components/TextReplacementPanel';
import { insertTextAtCursor } from './utils/textInsertion';
import { debounce } from './utils/debounce';

// Helper to get Beijing Date String (YYYY-MM-DD) with 04:00 AM cutoff
const getBeijingDateString = (timestamp: number) => {
  // Subtract 4 hours (4 * 60 * 60 * 1000 ms) to shift the cutoff to 04:00 AM
  const adjustedTimestamp = timestamp - 4 * 60 * 60 * 1000;
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date(adjustedTimestamp)).replace(/\//g, '-');
};

// Helper to get freeze timestamp (5:00 AM Beijing time the following day)
const getFreezeTimestamp = (timestamp: number) => {
  const betDateStr = getBeijingDateString(timestamp);
  const [year, month, day] = betDateStr.split('-').map(Number);
  // Beijing time is UTC+8. Day+1 05:00 AM Beijing time is equivalent to Day 21:00 PM UTC.
  return Date.UTC(year, month - 1, day, 21, 0, 0);
};

// Helper to get color for a number
const getNumberColor = (num: number | '') => {
  if (num === '') return { bg: 'bg-stone-100', text: 'text-stone-600', border: 'border-stone-200' };
  if (redNumbers.includes(num as number)) return { bg: 'bg-red-500', text: 'text-red-500', border: 'border-red-500' };
  if (blueNumbers.includes(num as number)) return { bg: 'bg-blue-500', text: 'text-blue-500', border: 'border-blue-500' };
  if (greenNumbers.includes(num as number)) return { bg: 'bg-emerald-500', text: 'text-emerald-500', border: 'border-emerald-500' };
  return { bg: 'bg-stone-800', text: 'text-stone-800', border: 'border-stone-800' };
};

const CollapsibleCombinationBet: React.FC<{ bet: any }> = ({ bet }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const totalAmount = bet.amount * (bet.tuoCount || 1);
  
  return (
    <div className="flex flex-col gap-0.5 border-b border-stone-100 last:border-0 pb-1 mb-1 last:pb-0 last:mb-0">
      <div className="flex justify-between items-center text-[12px]">
        <div className="flex items-center gap-1 flex-grow min-w-0">
          {bet.tuoCount && bet.tuoCount > 1 && (
            <button 
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1 hover:bg-stone-100 rounded transition-colors shrink-0"
            >
              <svg 
                xmlns="http://www.w3.org/2000/svg" 
                width="12" height="12" 
                viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
                className={`transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
              >
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </button>
          )}
          <span className="text-stone-700 font-bold truncate">
            {bet.isTuo ? (
              `${bet.tuoBase}拖${bet.tuoFollowers}${bet.type} 共${bet.tuoCount}组`
            ) : (
              bet.tuoCount && bet.tuoCount > 1 ? (
                `${bet.numbers.length}个复${bet.type} 共${bet.tuoCount}组`
              ) : (
                `${bet.numbers.map((n: any) => n.toString().padStart(2, '0')).join(',')} (${bet.type})`
              )
            )}
          </span>
        </div>
        <span className="text-rose-600 font-black shrink-0 ml-2">¥{totalAmount}</span>
      </div>
      
      {isExpanded && bet.tuoGroups && (
        <div className="mt-1 pl-3 flex flex-wrap gap-x-2 gap-y-0.5 bg-stone-50 rounded p-1.5 border border-stone-100">
          {bet.tuoGroups.map((group: any, gIdx: number) => (
            <div key={gIdx} className="text-[11px] text-stone-500 flex items-center gap-1">
              <span className="opacity-50">#{gIdx + 1}</span>
              <span className="font-medium text-stone-600">{group.map((n: any) => n.toString().padStart(2, '0')).join(',')}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const CollapsibleMultiZodiacBet: React.FC<{ bet: any }> = ({ bet }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const totalAmount = bet.amount * (bet.tuoCount || 1);
  
  return (
    <div className="flex flex-col gap-0.5 border-b border-stone-100 last:border-0 pb-1 mb-1 last:pb-0 last:mb-0">
      <div className="flex justify-between items-center text-[12px]">
        <div className="flex items-center gap-1 flex-grow min-w-0">
          {bet.tuoCount && bet.tuoCount > 1 && (
            <button 
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1 hover:bg-stone-100 rounded transition-colors shrink-0"
            >
              <svg 
                xmlns="http://www.w3.org/2000/svg" 
                width="12" height="12" 
                viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
                className={`transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
              >
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </button>
          )}
          <span className="text-stone-700 font-bold truncate">
            {bet.isTuo ? (
              `${bet.tuoBase}拖${bet.tuoFollowers}${bet.type} 共${bet.tuoCount}组`
            ) : (
              bet.tuoCount && bet.tuoCount > 1 ? (
                `${bet.zodiacs.join('')}复${bet.type} 共${bet.tuoCount}组`
              ) : (
                `${bet.zodiacs.join('')} (${bet.type || '连肖'})`
              )
            )}
          </span>
        </div>
        <span className="text-rose-600 font-black shrink-0 ml-2">¥{totalAmount}</span>
      </div>
      
      {isExpanded && bet.tuoGroups && (
        <div className="mt-1 pl-3 flex flex-wrap gap-x-2 gap-y-0.5 bg-stone-50 rounded p-1.5 border border-stone-100">
          {bet.tuoGroups.map((group: any, gIdx: number) => (
            <div key={gIdx} className="text-[11px] text-stone-500 flex items-center gap-1">
              <span className="opacity-50">#{gIdx + 1}</span>
              <span className="font-medium text-stone-600">{Array.isArray(group) ? group.join('') : group}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface CollapsibleBetItemProps {
  item: BetOrder;
  onDelete: (id: string) => void;
  renderHighlightedText: any;
}

const CollapsibleBetItem: React.FC<CollapsibleBetItemProps> = React.memo(function CollapsibleBetItem({ item, onDelete, renderHighlightedText }) {
  const [isExpanded, setIsExpanded] = useState(false);

  // Determine if this is a combination bet that should be folded
  const combinationItems = [
    ...item.combinationWinDeltas.flatMap(d => d.tuoGroups ? d.tuoGroups.map(g => ({ type: d.type, numbers: g, amount: d.amount })) : [d]),
    ...item.multiZodiacDeltas.flatMap(d => (d.tuoGroups && d.tuoGroups.length > 0) ? d.tuoGroups.map(g => ({ type: d.type || '连肖', zodiacs: g, amount: d.amount })) : [{ type: d.type || '连肖', zodiacs: d.zodiacs, amount: d.amount }]),
    ...item.sixZodiacDeltas.flatMap(d => (d.tuoGroups && d.tuoGroups.length > 0) ? d.tuoGroups.map(g => ({ type: d.type || '六肖', zodiacs: g, amount: d.amount })) : [{ type: d.type || '六肖', zodiacs: d.zodiacs, amount: d.amount }]),
    ...item.fiveZodiacDeltas.flatMap(d => (d.tuoGroups && d.tuoGroups.length > 0) ? d.tuoGroups.map(g => ({ type: d.type || '五肖', zodiacs: g, amount: d.amount })) : [{ type: d.type || '五肖', zodiacs: d.zodiacs, amount: d.amount }]),
    ...item.fourZodiacDeltas.flatMap(d => (d.tuoGroups && d.tuoGroups.length > 0) ? d.tuoGroups.map(g => ({ type: d.type || '四肖', zodiacs: g, amount: d.amount })) : [{ type: d.type || '四肖', zodiacs: d.zodiacs, amount: d.amount }]),
    ...item.multiTailDeltas,
    ...item.notInDeltas
  ];

  const isCollapsible = combinationItems.length > 1;

  if (!isCollapsible) {
    return (
      <div className="group flex items-start justify-between gap-1.5 p-1.5 bg-white rounded-lg shadow-sm border border-stone-100 hover:border-stone-300 transition-all">
        <div className="text-stone-600 font-mono text-[10px] leading-relaxed whitespace-pre-wrap flex-grow">
          {renderHighlightedText(item.text, item.lotteryType)}
        </div>
        <button
          onClick={() => onDelete(item.id)}
          className="opacity-0 group-hover:opacity-100 p-1 text-stone-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all shrink-0"
          title="删除此条"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <div 
        onClick={() => setIsExpanded(!isExpanded)}
        className="group flex items-start justify-between gap-1.5 p-1.5 bg-white rounded-lg shadow-sm border border-stone-100 hover:border-stone-300 transition-all cursor-pointer"
      >
        <div className="flex flex-col gap-0.5 flex-grow">
          <div className="text-stone-600 font-mono text-[10px] leading-relaxed whitespace-pre-wrap">
            {renderHighlightedText(item.text, item.lotteryType)}
          </div>
          <div className="flex items-center gap-2 text-[9px] text-stone-400 font-bold">
            <span>共 {combinationItems.length} 组</span>
            <span>{item.total} 元</span>
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              width="8" height="8" 
              viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
              className={`transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
            >
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </div>
        </div>
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onDelete(item.id);
          }}
          className="opacity-0 group-hover:opacity-100 p-1 text-stone-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all shrink-0"
          title="删除此条"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      
      {isExpanded && (
        <div className="ml-2 pl-2 border-l-2 border-stone-100 flex flex-col gap-1 max-h-none overflow-visible">
          {combinationItems.map((sub: any, idx) => (
            <div key={idx} className="text-[9px] text-stone-500 font-mono py-0.5 border-b border-stone-50 last:border-0">
              { 'numbers' in sub ? (
                <span>{sub.type || (sub.x + '不中')} {sub.numbers.map((n: number) => formatNumber(n)).join(',')} {sub.amount}元</span>
              ) : 'zodiacs' in sub ? (
                <span>{sub.type || '连肖'} {sub.zodiacs.join('')} {sub.amount}元</span>
              ) : null}
            </div>
          ))}
          {/* 正码定位下注：item.text 已包含 正x 前缀，position 字段标记对应位置 */}
          {item.position && (
            <div className="text-[9px] text-amber-600 font-mono py-0.5">
              正{['一','二','三','四','五','六'][item.position - 1]} 定位
            </div>
          )}
        </div>
      )}
    </div>
  );
});

const BatchBetItemPreview: React.FC<{
  item: any;
  renderBetText: (text: string, lType: string) => React.ReactNode;
  lotteryType: string;
}> = React.memo(({ item, renderBetText, lotteryType }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const allBets = [
    ...(item.multiZodiacBets || []),
    ...(item.combinationWinBets || []),
    ...(item.sixZodiacBets || []),
    ...(item.fiveZodiacBets || []),
    ...(item.fourZodiacBets || []),
  ];

  const complexBets = allBets;
  const hasComplex = allBets.length > 1 || allBets.some((b: any) => b.tuoCount && b.tuoCount > 1);

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2 px-3 py-1.5 bg-stone-50 rounded-lg border border-stone-100 shadow-sm transition-transform hover:scale-[1.01]">
        {hasComplex && (
          <button 
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-0.5 hover:bg-stone-200 rounded transition-colors"
          >
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              width="12" height="12" 
              viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
              className={`transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
            >
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>
        )}
        <div className="text-[14px] font-mono font-bold leading-relaxed whitespace-pre">
          {renderBetText(item.text, item.lotteryType || lotteryType)}
        </div>
        <div className="w-px h-3 bg-stone-200"></div>
        <span className="text-[14px] font-black text-emerald-600">¥{item.total}</span>
      </div>

      {isExpanded && hasComplex && (
        <div className="flex flex-col gap-2 p-3 bg-white rounded-xl border border-stone-100 shadow-inner ml-4">
          {complexBets.map((bet: any, bIdx: number) => (
            <div key={bIdx} className="flex flex-col gap-1 border-b border-stone-50 last:border-0 pb-1.5 mb-1.5 last:pb-0 last:mb-0">
              <div className="flex justify-between items-center text-[11px] font-black text-stone-400 italic">
                <span>组合详情 (#{bIdx + 1})</span>
                <span className="text-emerald-500">共 {bet.tuoCount || (bet.tuoGroups ? bet.tuoGroups.length : 1)} 组</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {bet.tuoGroups && bet.tuoGroups.length > 0 ? (
                  bet.tuoGroups.map((group: any, gIdx: number) => (
                    <div key={gIdx} className="px-2 py-0.5 bg-stone-50 rounded text-[10px] font-bold text-stone-600 border border-stone-100">
                      {Array.isArray(group) ? group.join(', ') : group}
                    </div>
                  ))
                ) : (
                  <div className="px-2 py-0.5 bg-stone-50 rounded text-[10px] font-bold text-stone-600 border border-stone-100">
                    {Array.isArray(bet.zodiacs) ? bet.zodiacs.join(', ') : bet.zodiacs}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

interface BatchImportRowProps {
  row: BatchImportEntry;
  idx: number;
  onUpdate: (rowId: string, content: string) => void;
  onInsert: (rowId: string) => void;
  onDelete: (rowId: string) => void;
  renderHighlight: (text: string, validPhrases: string[], invalidPhrases: string[]) => React.ReactNode;
  renderBetText: (text: string, lType: string) => React.ReactNode;
  defaultLottery: string;
  drawNumbers: Record<string, (number | '')[]>;
  specialMultipliers: Record<string, number>;
  textReplacements: TextReplacement[];
  // 🔴 新增：未识别彩种是否默认使用新澳
  useDefaultLotteryType?: boolean;
}

const BatchImportRow: React.FC<BatchImportRowProps> = React.memo(({ row, idx, onUpdate, onInsert, onDelete, renderHighlight, renderBetText, defaultLottery, drawNumbers, specialMultipliers, textReplacements, useDefaultLotteryType }) => {
  // 本地状态用于立即显示用户输入（无延迟）
  const [localContent, setLocalContent] = useState(row.content);

  // 解析结果使用 debounce，延迟 300ms
  const [parsedContent, setParsedContent] = useState(row.content);

  useEffect(() => {
    setLocalContent(row.content);
    setParsedContent(row.content);
  }, [row.content]);

  // Debounce 解析，300ms 延迟
  const debouncedSetParsed = useMemo(
    () => debounce((content: string) => {
      setParsedContent(content);
    }, 300),
    []
  );

  // 使用 useCallback 避免不必要的父组件更新
  const rowId = row.id;
  const handleContentChange = useCallback((content: string) => {
    setLocalContent(content); // 立即更新显示
    onUpdate(rowId, content); // 通知父组件（但不会触发子组件重新渲染）
    debouncedSetParsed(content); // 延迟解析
  }, [onUpdate, rowId, debouncedSetParsed]);

  const result = useMemo(() => parseMultiLotteryInput(parsedContent, textReplacements), [parsedContent, textReplacements]);

  // 🔴 新增：计算替换后的文本用于高亮显示
  const replacedContent = useMemo(() => {
    if (!textReplacements || textReplacements.length === 0) return localContent;

    let replaced = localContent;
    const enabledRules = textReplacements
      .filter(r => r.enabled)
      .sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));

    for (const rule of enabledRules) {
      const escapedFrom = rule.fromText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escapedFrom, 'g');
      replaced = replaced.replace(regex, rule.toText);
    }

    return replaced;
  }, [localContent, textReplacements]);

  const hasErrors = result.segments.some(s => s.parsed.errors.length > 0) || (row.content.trim().length > 0 && result.segments.length === 0);
  const hasBets = result.segments.some(s => s.parsed.items.length > 0);
  const hasLottery = result.segments.some(s => !!s.lotteryType);
  
  let signalColor = "bg-stone-200";
  if (hasErrors || (!hasBets && row.content.trim().length > 0)) {
    signalColor = "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)]";
  } else if (!hasLottery && hasBets && !useDefaultLotteryType) {
    // 未识别彩种且开关关闭 → 琥珀色警告
    signalColor = "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]";
  } else if (hasBets) {
    signalColor = "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]";
  }

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = '0px';
      const scrollHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = Math.max(50, scrollHeight) + 'px';
    }
  }, [localContent]);

  // Logic for totals and winning status
  const totalBetAmount = useMemo(() => {
    return result.segments.reduce((acc, seg) => 
      acc + seg.parsed.items.reduce((ia, item) => ia + item.total, 0)
    , 0);
  }, [result]);

  const winningBreakdowns = useMemo(() => {
    const breakdowns: { lType: string; items: { type: string; amount: number; multiplier: number; win: number }[] }[] = [];
    result.segments.forEach(seg => {
      // 🔴 修复：开关开启时用'新澳'作为 fallback，确保中奖判定能正确执行
      const lType = seg.lotteryType || (useDefaultLotteryType ? '新澳' : defaultLottery);
      const draws = drawNumbers[lType];
      if (draws && draws.length === 7 && draws.every(n => n !== '')) {
        const segBreakdown: { type: string; amount: number; multiplier: number; win: number }[] = [];
        seg.parsed.items.forEach(item => {
          const itemBreakdown = getWinningBreakdown(
            item.numberDeltas,
            item.flatNumberDeltas || {},
            item.zodiacDeltas,
            item.teXiaoDeltas || {},
            item.tailDeltas,
            item.multiZodiacBets,
            item.sixZodiacBets,
            item.fiveZodiacBets,
            item.fourZodiacBets,
            item.multiTailBets,
            item.notInBets,
            item.combinationWinBets || [],
            item.specialAttributeDeltas || {},
            draws,
            lType,
            specialMultipliers,
            item.position // 🔴 新增：传递正码定位位置
          );
          segBreakdown.push(...itemBreakdown);
        });
        if (segBreakdown.length > 0) {
           breakdowns.push({ lType, items: segBreakdown });
        }
      }
    });
    return breakdowns;
  }, [result, drawNumbers, defaultLottery, specialMultipliers, useDefaultLotteryType]);

  const totalWinAmount = useMemo(() => {
    return winningBreakdowns.reduce((acc, br) => 
      acc + br.items.reduce((ia, item) => ia + item.win, 0)
    , 0);
  }, [winningBreakdowns]);

  const winningBadges = useMemo(() => {
    // 🔴 核心修改：在批量导入页汇总面板，将同彩种中奖类型相同的项进行金额合并展示。
    const mergedBadges: Record<string, { type: string; win: number; amount: number }> = {};

    winningBreakdowns.forEach(br => {
      br.items.forEach(i => {
        // 使用 type 作为唯一 key 进行同类型合并
        const key = i.type;
        if (mergedBadges[key]) {
          mergedBadges[key].win += i.win;
          mergedBadges[key].amount += i.amount;
        } else {
          mergedBadges[key] = { type: i.type, win: i.win, amount: i.amount };
        }
      });
    });

    // 合并后，将总的该类型中奖对应的“下注金额”追加到文本类型后面进行展示，格式为：“类型+总下注金额” (这里是 amount 的总计)
    return Object.values(mergedBadges).map(badge => {
      return {
        // 展示文字形式如：特15 或者 三连肖10
        // 将 + 号也去掉，直接以 “类型+下注金额” 展示，例如：特15, 三连肖10
        type: `${badge.type}${badge.amount.toFixed(1).replace(/\.0$/, '')}`,
        win: badge.win,
        amount: badge.amount
      };
    });
  }, [winningBreakdowns]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-start gap-4 p-4 bg-white rounded-2xl border border-stone-200 hover:border-stone-400 transition-all group"
    >
      {/* 1. Status Light & Serial Number */}
      <div className="flex flex-col items-center gap-3 shrink-0 pt-3">
        <div className={`w-3 h-3 rounded-full transition-all duration-300 ${signalColor}`}></div>
        <div className="w-8 text-[12px] font-black text-stone-300 text-center">{idx + 1}</div>
      </div>
      
      {/* 2. Enhanced Input (Fixed Width & Perfect Caret Sync) */}
      <div className="w-[450px] shrink-0">
        <div className="relative bg-stone-50 rounded-xl border border-stone-100 focus-within:border-stone-300 focus-within:bg-white transition-all overflow-hidden">
          {/* Highlight layer - PERFECT SYNC */}
          <div
            className="absolute inset-0 pointer-events-none p-3 whitespace-pre-wrap break-words text-[14px] font-mono font-bold leading-[1.6] opacity-100 z-0 select-none overflow-hidden"
            style={{
              boxSizing: 'border-box',
              border: '1px solid transparent',
              fontFamily: 'font-mono'
            }}
          >
            {renderHighlight(replacedContent, result.validPhrases || [], result.invalidPhrases || [])}
          </div>
          {/* Real input */}
          <textarea
            ref={textareaRef}
            value={localContent}
            onChange={(e) => handleContentChange(e.target.value)}
            onContextMenu={async (e) => {
              e.preventDefault();
              console.log('批量导入：右键点击');

              // 保存 textarea 引用，因为 e.currentTarget 在异步后会变成 null
              const textarea = e.currentTarget;

              try {
                const text = await navigator.clipboard.readText();
                console.log('批量导入：成功读取剪贴板:', text);
                insertTextAtCursor(textarea, text);
              } catch (err) {
                console.error('批量导入：无法读取剪贴板:', err);
                alert('无法读取剪贴板。请检查浏览器权限设置，或使用 Ctrl+V 粘贴。');
              }
            }}
            className="w-full p-3 bg-transparent border-none outline-none relative z-10 text-[14px] font-mono font-bold leading-[1.6] resize-none block overflow-hidden caret-stone-800"
            style={{ 
              boxSizing: 'border-box',
              border: '1px solid transparent',
              fontFamily: 'font-mono',
              color: 'transparent',
              WebkitTextFillColor: 'transparent'
            }}
            placeholder="请输入注单内容..."
          />
        </div>
      </div>

      {/* 3. Parsing Results Grouped by Lottery Type */}
      <div className="flex-grow flex flex-col gap-3 min-w-[300px]">
        {result.segments.length > 0 ? (
          result.segments.map((seg, sIdx) => {
            // 🔴 新增：处理未识别彩种的默认值逻辑
            const displayLotteryType = seg.lotteryType || (useDefaultLotteryType ? '新澳' : '');
            const isDefaultLottery = !seg.lotteryType && useDefaultLotteryType;

            return (
            <div key={sIdx} className="flex gap-4 items-start pb-2 border-b border-stone-50 last:border-0 last:pb-0">
              {/* Lottery Badge Linked To These Bets */}
              <div className="shrink-0 pt-1">
                {displayLotteryType ? (
                  <div className={`px-2.5 py-1 ${isDefaultLottery ? 'bg-orange-100 border border-orange-300' : 'bg-emerald-500'} ${isDefaultLottery ? 'text-orange-700' : 'text-white'} rounded-lg shadow-sm flex items-center justify-center min-w-[55px]`}>
                    <span className="text-[11px] font-black">{displayLotteryType}</span>
                  </div>
                ) : (
                  <div className="px-2.5 py-1 bg-rose-50 text-rose-500 rounded-lg border border-rose-100 items-center justify-center min-w-[55px]">
                    <span className="text-[11px] font-black italic">未识别</span>
                  </div>
                )}
              </div>

              {/* Bets for this segment */}
              <div className="flex-grow flex flex-wrap gap-2">
                {seg.parsed.items.length > 0 ? (
                  seg.parsed.items.map((item, iIdx) => (
                    <BatchBetItemPreview
                      key={iIdx}
                      item={item}
                      renderBetText={renderBetText}
                      lotteryType={displayLotteryType || defaultLottery}
                    />
                  ))
                ) : (
                   <span className="text-[12px] text-stone-300 italic pt-2">无识别项</span>
                )}
              </div>
            </div>
            );
          })
        ) : (
          row.content.trim().length > 0 ? (
            <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-100 text-[12px] font-bold text-rose-500 italic flex items-center gap-2">
               <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
               未识别到彩种或有效的下注内容
            </div>
          ) : (
            <span className="text-[12px] text-stone-300 italic pt-2">待输入...</span>
          )
        )}
      </div>

      {/* 4. Winning Stats (New) */}
      <div className="flex flex-col gap-2 shrink-0 min-w-[160px] bg-stone-50/50 p-3 rounded-2xl border border-stone-100/50 self-stretch justify-center">
        <div className="flex justify-between items-center text-[12px]">
          <span className="text-stone-400 font-bold uppercase tracking-tighter">总注额</span>
          <span className="text-stone-700 font-extrabold font-mono">¥{totalBetAmount}</span>
        </div>
        
        {totalWinAmount > 0 ? (
          <>
            <div className="w-full h-px bg-stone-200/50"></div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">中奖类型</span>
              <div className="flex flex-wrap gap-1">
                {winningBadges.map((badge, bIdx) => (
                  <span key={bIdx} className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-black rounded-md">
                    {badge.type}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex justify-between items-center text-[12px]">
              <span className="text-emerald-500 font-bold uppercase tracking-tighter">中奖总计</span>
              <span className="text-emerald-600 font-extrabold font-mono text-sm">¥{totalWinAmount.toFixed(1)}</span>
            </div>
          </>
        ) : (
          <>
            <div className="w-full h-px bg-stone-200/50"></div>
            <span className="text-[10px] font-black text-stone-300 uppercase italic text-center">暂未中奖</span>
          </>
        )}
      </div>

      {/* 5. Row Actions */}
      <div className="flex flex-col gap-1 shrink-0 pt-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => onInsert(rowId)}
          className="p-2.5 text-stone-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
          title="在下方插入一行"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
        </button>
        <button
          onClick={() => onDelete(rowId)}
          className="p-2.5 text-stone-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
          title="删除此行"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
    </motion.div>
  );
});

// ==========================================
// 🔴 性能优化：模块级缓存常量 — 只初始化一次，避免每次渲染重建
// ==========================================

// 生肖 Set：O(1) 查找代替数组 O(12) 遍历
const zodiacSet = new Set<string>(zodiacs);

// 微信消息日期行正则：匹配 "2026年12月15日 21:25" 格式
const WECHAT_DATE_LINE_RE = /^\d{4}年\d{1,2}月\d{1,2}日\s+\d{1,2}:\d{2}$/;

// 解析微信粘贴板内容：按"发件人 + 时间行"边界切割成独立消息
function parseWeChatClipboard(text: string): WechatImportEntry[] {
  const lines = text.split('\n');
  const entries: WechatImportEntry[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const nextLine = (lines[i + 1] ?? '').trim();

    if (WECHAT_DATE_LINE_RE.test(nextLine)) {
      // lines[i] = 发件人，lines[i+1] = 时间
      const sender = line.trim();
      const datetime = nextLine;
      i += 2;

      // 收集内容行，直到下一个"发件人+时间"边界
      const contentLines: string[] = [];
      while (i < lines.length) {
        const ahead = (lines[i + 1] ?? '').trim();
        if (WECHAT_DATE_LINE_RE.test(ahead)) break; // 下一行是时间行 → 当前行是下一条消息的发件人
        contentLines.push(lines[i]);
        i++;
      }

      // 去掉末尾多余空行
      while (contentLines.length > 0 && contentLines[contentLines.length - 1].trim() === '') {
        contentLines.pop();
      }

      entries.push({
        id: Math.random().toString(36).substr(2, 9),
        sender,
        datetime,
        content: contentLines.join('\n'),
      });
    } else {
      i++;
    }
  }

  return entries;
}

// 注单内容分割正则（只编译一次）
// 🔴 正码定位下注：正[一二三四五六] 作为整体匹配前缀，后续文本按原逻辑解析
const BET_CONTENT_SPLIT_REGEX = /(三中三二中二|二中二三中三|三中三|二中二|三中二|特碰|特肖|平码|独平|(?:平特|平)?\d+(?:[.,，]\d+)*[.,，]?(?:[二三四五2345两]?连尾|[二三四五两]尾)|(?:平特|平)?\d+(?:[.,，]\d+)*[.,，]?尾|\d+头|正[一二三四五六](?:特|特码)?|正[一二三四五六]|\d{1,2}|家肖|野肖|男肖|女肖|天肖|地肖|吉肖|凶肖|美肖|丑肖|[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑]|红单|红双|蓝单|蓝双|绿单|绿双|金肖|木肖|水肖|火肖|土肖|红肖|蓝肖|绿肖|前肖|后肖|单|双|大|小|红|绿|蓝|家|野|男|女|天|地|吉|凶|美|丑|合单|合双|[五六七八九十]{1,2}不中|\d{1,2}不中|拖|红波|蓝波|绿波|大数|小数|单数|双数|金|木|水|火|土|不要|其他各|其他)/;

// 占位符还原映射（模块级，只创建一次）
const PLACEHOLDER_RESTORE_MAP: Record<string, string> = {
  '⚙': '金肖',
  '⚘': '木肖',
  '⚡': '水肖',
  '⚗': '火肖',
  '⚛': '土肖',
  '⚐': '红肖',
  '⚑': '蓝肖',
  '⚒': '绿肖',
  '⚔': '前肖',
  '⚕': '后肖',
};

// 占位符预编译正则（只编译一次）
const PLACEHOLDER_RESTORE_REGEXES: Array<{ regex: RegExp; original: string }> = Object.entries(PLACEHOLDER_RESTORE_MAP).map(([ph, orig]) => ({ regex: new RegExp(ph, 'g'), original: orig }));

// 占位符字符集（用于 early-exit 快速检查）
const PLACEHOLDER_CHARS = Object.keys(PLACEHOLDER_RESTORE_MAP).join('');

// 头路号码范围缓存（0头→1-9，1头→10-19，...，4头→40-49）
const HEAD_RANGE_CACHE: Record<number, number[]> = (() => {
  const cache: Record<number, number[]> = {};
  for (let d = 0; d <= 4; d++) {
    const nums: number[] = [];
    if (d === 0) {
      for (let i = 1; i <= 9; i++) nums.push(i);
    } else {
      for (let i = d * 10; i < (d + 1) * 10 && i <= 49; i++) nums.push(i);
    }
    cache[d] = nums;
  }
  return cache;
})();

// 复合生肖词 → 生肖列表映射（用于高亮）
const COMPOUND_ZODIAC_MAP: Record<string, string[]> = {
  '家肖': domesticZodiacs,
  '野肖': wildZodiacs,
  '男肖': maleZodiacs,
  '女肖': femaleZodiacs,
  '天肖': heavenZodiacs,
  '地肖': earthZodiacs,
  '吉肖': luckyZodiacs,
  '凶肖': unluckyZodiacs,
  '美肖': luckyZodiacs,
  '丑肖': unluckyZodiacs,
};
function restorePlaceholders(text: string): string {
  if (!PLACEHOLDER_CHARS.split('').some(c => text.includes(c))) return text;
  let result = text;
  for (const { regex, original } of PLACEHOLDER_RESTORE_REGEXES) {
    result = result.replace(regex, original);
  }
  return result;
}

// 组合类 token Set（O(1) 查找）
const COMBO_TYPE_TOKENS = new Set(['三中三二中二', '二中二三中三', '三中三', '二中二', '三中二', '特碰']);

// 特殊属性 token Set（O(1) 查找）
const SPECIAL_ATTR_TOKENS = new Set([
  '单', '双', '大', '小', '红', '绿', '蓝',
  '红单', '红双', '蓝单', '蓝双', '绿单', '绿双',
  '家', '野', '男', '女', '天', '地', '吉', '凶', '美', '丑',
  '合单', '合双', '红波', '蓝波', '绿波', '大数', '小数', '单数', '双数',
]);

// 五行字符 Set（O(1) 查找）
const FIVE_ELEMENT_CHARS = new Set(['金', '木', '水', '火', '土']);

// 生肖属性查找表（首字 → 生肖数组）— 模块加载时从 constants 常量构建一次
const ZODIAC_ATTR_LOOKUP: Record<string, string[]> = {
  '金': metalZodiacs,
  '木': woodZodiacs,
  '水': waterZodiacs,
  '火': fireZodiacs,
  '土': earthZodiacs_Zodiac,
  '红': redZodiacs,
  '蓝': blueZodiacs,
  '绿': greenZodiacs,
  '前': frontZodiacs,
  '后': backZodiacs,
};

// 模块级解析缓存：content+替换规则 → 解析结果。
// 批量页同一行内容会被 batchTotals、行组件、确认按钮多处重复解析，缓存命中即跳过 30+ 正则全量扫描。
const _parseCacheMap = new Map<string, ReturnType<typeof parseMultiLotteryInput>>();
const cachedParseMultiLotteryInput = (content: string, replacements: TextReplacement[]): ReturnType<typeof parseMultiLotteryInput> => {
  const repKey = replacements.length ? JSON.stringify(replacements) : '';
  const key = content + '\u0000' + repKey;
  const hit = _parseCacheMap.get(key);
  if (hit) return hit;
  const result = parseMultiLotteryInput(content, replacements);
  if (_parseCacheMap.size > 4000) _parseCacheMap.clear();
  _parseCacheMap.set(key, result);
  return result;
};

// 模块级行合计缓存：批次上下文（开奖号/赔率/默认彩种/替换规则）+ 内容 → {总下注, 总中奖}。
// 任一行按键导致 batchRows 变化时，其余 999 行直接命中缓存，避免全量重算中奖。
const _batchRowTotalsMap = new Map<string, { bet: number; win: number }>();
const getCachedRowTotals = (stamp: string, content: string): { bet: number; win: number } | undefined => _batchRowTotalsMap.get(stamp + '|' + content);
const setCachedRowTotals = (stamp: string, content: string, totals: { bet: number; win: number }) => {
  if (_batchRowTotalsMap.size > 4000) _batchRowTotalsMap.clear();
  _batchRowTotalsMap.set(stamp + '|' + content, totals);
};

function useDragScroll() {
  const ref = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const startScrollLeft = useRef(0);

  const onMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    startX.current = e.clientX;
    startScrollLeft.current = ref.current?.scrollLeft ?? 0;
    if (ref.current) ref.current.style.cursor = 'grabbing';
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current || !ref.current) return;
    e.preventDefault();
    const dx = e.clientX - startX.current;
    ref.current.scrollLeft = startScrollLeft.current - dx;
  };

  const onMouseUp = () => {
    isDragging.current = false;
    if (ref.current) ref.current.style.cursor = 'grab';
  };

  return { ref, onMouseDown, onMouseMove, onMouseUp, onMouseLeave: onMouseUp };
}

export default function App() {
  const { user, loading: authLoading, logout, deductPoints } = useAuth();
  const [currentPage, setCurrentPage] = useState<'order' | 'draw' | 'batch' | 'wechat' | 'confirm' | 'admin'>('order');
  const [selectedNumbers, setSelectedNumbers] = useState<Set<number>>(new Set());
  const [inputText, setInputText] = useState('');
  const [selectedLotteryType, setSelectedLotteryType] = useState<string>(() => loadFromStorage(STORAGE_KEYS.SELECTED_LOTTERY_TYPE, lotteryTypes[0]));
  const [isLotteryTypeLocked, setIsLotteryTypeLocked] = useState<boolean>(() => loadFromStorage(STORAGE_KEYS.IS_LOTTERY_TYPE_LOCKED, false));
  const [selectedBasketId, setSelectedBasketId] = useState<string>(() => loadFromStorage(STORAGE_KEYS.SELECTED_BASKET_ID, 'A'));
  const [baskets, setBaskets] = useState<string[]>(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T']);

  const [allPendingBets, setAllPendingBets] = useState<Record<string, BetOrder[]>>({});
  const hasPendingSyncedRef = useRef(false); // Track if pending bets have been synced from server

  const defaultMultipliers = useMemo(() => {
    return lotteryTypes.reduce((acc, type) => {
      const isHigh = ['新澳', '老澳', '香港', '老cc'].includes(type);
      return { ...acc, [type]: isHigh ? 47 : 46 };
    }, {} as Record<string, number>);
  }, []);

  const [basketPresets, setBasketPresets] = useState<Record<string, { name?: string, specialMultipliers: Record<string, number>, commissionRate: number }>>(() => {
    return loadFromStorage(STORAGE_KEYS.BASKET_PRESETS, {});
  });

  const [specialMultipliers, setSpecialMultipliers] = useState<Record<string, number>>(() => {
    const presets = loadFromStorage<Record<string, any>>(STORAGE_KEYS.BASKET_PRESETS, {});
    const basketId = loadFromStorage(STORAGE_KEYS.SELECTED_BASKET_ID, 'A');
    if (presets[basketId]?.specialMultipliers) {
      return presets[basketId].specialMultipliers;
    }
    return loadFromStorage(STORAGE_KEYS.SPECIAL_MULTIPLIERS, defaultMultipliers);
  });

  const [commissionRate, setCommissionRate] = useState<number>(() => {
    const presets = loadFromStorage<Record<string, any>>(STORAGE_KEYS.BASKET_PRESETS, {});
    const basketId = loadFromStorage(STORAGE_KEYS.SELECTED_BASKET_ID, 'A');
    if (presets[basketId]?.commissionRate !== undefined) {
      return presets[basketId].commissionRate;
    }
    return loadFromStorage(STORAGE_KEYS.COMMISSION_RATE, 4);
  });

  const [editingMultiplierType, setEditingMultiplierType] = useState<string | null>(null);
  const [editingMultiplierValue, setEditingMultiplierValue] = useState<string>('');
  const [isEditingCommission, setIsEditingCommission] = useState<boolean>(false);
  const [editingCommissionValue, setEditingCommissionValue] = useState<string>('');

  // Quick Phrases state
  const [quickPhrases, setQuickPhrases] = useState<QuickPhrase[]>([]);

  // Text Replacements state
  const [textReplacements, setTextReplacements] = useState<TextReplacement[]>([]);
  const [isReplacementPanelOpen, setIsReplacementPanelOpen] = useState(false);

  // State for basket name editing
  const [editingBasketId, setEditingBasketId] = useState<string | null>(null);
  const [editingBasketName, setEditingBasketName] = useState<string>('');

  const hasPresetsSyncedRef = useRef(false);

  // Wrapper handlers to update presets state, local multipliers, commission rates and localStorage
  const handleUpdateSpecialMultipliers = (newMultipliers: Record<string, number> | ((prev: Record<string, number>) => Record<string, number>)) => {
    setSpecialMultipliers(prev => {
      const updated = typeof newMultipliers === 'function' ? newMultipliers(prev) : newMultipliers;
      setBasketPresets(prevPresets => {
        const nextPresets = {
          ...prevPresets,
          [selectedBasketId]: {
            ...prevPresets[selectedBasketId],
            specialMultipliers: updated,
            commissionRate: prevPresets[selectedBasketId]?.commissionRate ?? commissionRate
          }
        };
        saveToStorage(STORAGE_KEYS.BASKET_PRESETS, nextPresets);
        return nextPresets;
      });
      return updated;
    });
  };

  const handleResetSpecialMultipliers = (defaults: Record<string, number>) => {
    setSpecialMultipliers(defaults);
    setBasketPresets(prevPresets => {
      const nextPresets = {
        ...prevPresets,
        [selectedBasketId]: {
          ...prevPresets[selectedBasketId],
          specialMultipliers: defaults,
          commissionRate: prevPresets[selectedBasketId]?.commissionRate ?? commissionRate
        }
      };
      saveToStorage(STORAGE_KEYS.BASKET_PRESETS, nextPresets);
      return nextPresets;
    });
  };

  const handleUpdateCommissionRate = (newRate: number | ((prev: number) => number)) => {
    setCommissionRate(prev => {
      const updated = typeof newRate === 'function' ? newRate(prev) : newRate;
      setBasketPresets(prevPresets => {
        const nextPresets = {
          ...prevPresets,
          [selectedBasketId]: {
            ...prevPresets[selectedBasketId],
            specialMultipliers: prevPresets[selectedBasketId]?.specialMultipliers ?? specialMultipliers,
            commissionRate: updated
          }
        };
        saveToStorage(STORAGE_KEYS.BASKET_PRESETS, nextPresets);
        return nextPresets;
      });
      return updated;
    });
  };

  const getBasketDisplayName = (id: string) => {
    return basketPresets[id]?.name || `篮子 ${id}`;
  };

  const handleRenameBasket = (id: string, newName: string) => {
    const trimmed = newName.trim();
    setBasketPresets(prevPresets => {
      const currentPreset = prevPresets[id] || {
        specialMultipliers: defaultMultipliers,
        commissionRate: 4
      };

      const nextPresets = {
        ...prevPresets,
        [id]: {
          ...currentPreset,
          name: trimmed || undefined
        }
      };
      saveToStorage(STORAGE_KEYS.BASKET_PRESETS, nextPresets);
      return nextPresets;
    });
    setEditingBasketId(null);
  };

  const sanitizeFilename = (name: string): string => {
    return name.replace(/[\\/:*?"<>|]/g, '_');
  };
  const pendingBets = useMemo(() => allPendingBets[selectedBasketId] || [], [allPendingBets, selectedBasketId]);

  const setPendingBets = (newBets: BetOrder[] | ((prev: BetOrder[]) => BetOrder[])) => {
    setAllPendingBets(prev => {
      const current = prev[selectedBasketId] || [];
      const updated = typeof newBets === 'function' ? newBets(current) : newBets;
      return { ...prev, [selectedBasketId]: updated };
    });
  };
  const [deletedBetsHistory, setDeletedBetsHistory] = useState<{
    item: BetOrder;
    index: number;
  }[]>([]);
  const [amount, setAmount] = useState<number | ''>('');
  
  // Parsing logic for textarea input
  const parsedResult = useMemo(() => parseMultiLotteryInput(inputText, textReplacements), [inputText, textReplacements]);

  const mergedParsedData = useMemo(() => {
    const { segments } = parsedResult;
    const merged: TextParsedData = {
      bets: {},
      flatBets: {},
      zodiacBets: {},
      tailBets: {},
      teXiaoBets: {},
      specialAttributeBets: {},
      multiZodiacBets: [],
      sixZodiacBets: [],
      fiveZodiacBets: [],
      fourZodiacBets: [],
      multiTailBets: [],
      notInBets: [],
      combinationWinBets: [],
      errors: []
    };

    let lastAmount: number | '' = '';
    let anyPatternFound = false;
    const mergedSelected = new Set<number>();

    segments.forEach(seg => {
      const p = seg.parsed;
      p.selectedNumbers.forEach(n => mergedSelected.add(n));
      Object.entries(p.parsedBets).forEach(([n, a]) => merged.bets[Number(n)] = (merged.bets[Number(n)] || 0) + (a as number));
      Object.entries(p.parsedFlatBets).forEach(([n, a]) => merged.flatBets[Number(n)] = (merged.flatBets[Number(n)] || 0) + (a as number));
      Object.entries(p.parsedZodiacBets).forEach(([z, a]) => merged.zodiacBets[z] = (merged.zodiacBets[z] || 0) + (a as number));
      Object.entries(p.parsedTailBets).forEach(([t, a]) => merged.tailBets[Number(t)] = (merged.tailBets[Number(t)] || 0) + (a as number));
      Object.entries(p.parsedTeXiaoBets).forEach(([z, a]) => merged.teXiaoBets[z] = (merged.teXiaoBets[z] || 0) + (a as number));
      Object.entries(p.parsedSpecialAttributeBets).forEach(([attr, a]) => merged.specialAttributeBets[attr] = (merged.specialAttributeBets[attr] || 0) + (a as number));
      merged.multiZodiacBets.push(...p.parsedMultiZodiacBets);
      merged.sixZodiacBets.push(...p.parsedSixZodiacBets);
      merged.fiveZodiacBets.push(...p.parsedFiveZodiacBets);
      merged.fourZodiacBets.push(...p.parsedFourZodiacBets);
      merged.multiTailBets.push(...p.parsedMultiTailBets);
      merged.notInBets.push(...p.parsedNotInBets);
      merged.combinationWinBets.push(...p.parsedCombinationWinBets);
      merged.errors.push(...p.errors);
      if (p.lastAmount !== '') lastAmount = p.lastAmount;
      if (p.anyPatternFound) anyPatternFound = true;
    });

    return { ...merged, lastAmount, anyPatternFound, selectedNumbers: mergedSelected };
  }, [parsedResult]);

  useEffect(() => {
    if (mergedParsedData.anyPatternFound || mergedParsedData.errors.length > 0) {
      setSelectedNumbers(mergedParsedData.selectedNumbers);
      setAmount(mergedParsedData.lastAmount);
    } else {
      setSelectedNumbers(new Set());
      setAmount('');
    }

    const firstRecognized = parsedResult.firstRecognizedType || parsedResult.segments.find(s => s.lotteryType)?.lotteryType;
    if (firstRecognized && !isLotteryTypeLocked) {
      setSelectedLotteryType(firstRecognized);
    }
  }, [mergedParsedData, isLotteryTypeLocked, parsedResult.segments]);
  
  const [oddEvenFilter, setOddEvenFilter] = useState<'odd' | 'even' | null>(null);
  const [sumOddEvenFilter, setSumOddEvenFilter] = useState<'odd' | 'even' | null>(null);
  const [colorFilter, setColorFilter] = useState<'red' | 'green' | 'blue' | null>(null);
  const [sizeFilter, setSizeFilter] = useState<'big' | 'small' | null>(null);
  const [domesticWildFilter, setDomesticWildFilter] = useState<'domestic' | 'wild' | null>(null);
  const [maleFemaleFilter, setMaleFemaleFilter] = useState<'male' | 'female' | null>(null);
  const [heavenEarthFilter, setHeavenEarthFilter] = useState<'heaven' | 'earth' | null>(null);
  const [luckyUnluckyFilter, setLuckyUnluckyFilter] = useState<'lucky' | 'unlucky' | null>(null);
  const [fiveElementFilter, setFiveElementFilter] = useState<string | null>(null);
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);

  const amountInputRef = useRef<HTMLInputElement>(null);
  const dragScrollOrder = useDragScroll();
  const dragScrollConfirm = useDragScroll();

  const [zodiacBetAmounts, setZodiacBetAmounts] = useState<Record<string, number | ''>>({});
  const [tailBetAmounts, setTailBetAmounts] = useState<Record<number, number | ''>>({});
  
  const [multiZodiacSelection, setMultiZodiacSelection] = useState<string[]>([]);
  const [multiZodiacAmount, setMultiZodiacAmount] = useState<number | ''>('');

  // Final confirmed bets for the table
  const [confirmedBets, setConfirmedBets] = useState<ConfirmedBet[]>([]);

  // Refs for tracking synchronization state
  const hasSyncedRef = useRef(false);
  const skipNextSyncPostRef = useRef(false);

  // 1. Initial Load Sync: When user logins, load bets and presets from database and merge
  useEffect(() => {
    if (user) {
      hasSyncedRef.current = false;
      fetch('/api/sync/bets')
        .then(res => {
          if (res.ok) return res.json();
          throw new Error('Sync fetch failed');
        })
        .then(data => {
          if (data.bets) {
            skipNextSyncPostRef.current = true;
            setConfirmedBets(data.bets);
            hasSyncedRef.current = true; // Only mark sync successful when data is loaded
          }
        })
        .catch(err => {
          console.error('Initial bets sync failed:', err);
          // Do not set hasSyncedRef.current to true to prevent overwriting server data if load fails
        });

      // Fetch pending bets from server
      hasPendingSyncedRef.current = false;
      fetch('/api/pending-bets')
        .then(res => {
          if (res.ok) return res.json();
          throw new Error('Pending bets fetch failed');
        })
        .then(data => {
          if (data.allPendingBets) {
            setAllPendingBets(data.allPendingBets);
            hasPendingSyncedRef.current = true;
          }
        })
        .catch(err => {
          console.error('Initial pending bets sync failed:', err);
          // Fallback to localStorage if server fails
          const localKey = getStorageKey(STORAGE_KEYS.ALL_PENDING_BETS, user.id);
          const localPending = loadFromStorage(localKey, {});
          setAllPendingBets(localPending);
          hasPendingSyncedRef.current = true;
        });

      // Fetch user presets from database
      hasPresetsSyncedRef.current = false;
      fetch('/api/sync/presets')
        .then(res => {
          if (res.ok) return res.json();
          throw new Error('Presets fetch failed');
        })
        .then(data => {
          if (data.presets) {
            // 🔴 修复：合并服务器数据与本地数据，空对象 {} 不覆盖本地已有的 specialMultipliers
            const localPresets = loadFromStorage<Record<string, any>>(STORAGE_KEYS.BASKET_PRESETS, {});
            const mergedPresets: Record<string, any> = { ...localPresets };
            Object.keys(data.presets).forEach(id => {
              const serverMultipliers = data.presets[id]?.specialMultipliers;
              const localMultipliers = localPresets[id]?.specialMultipliers;
              // 服务器端 specialMultipliers 为空对象或缺失时，保留本地的值，再 fallback 到默认值
              const hasServerMultipliers = serverMultipliers && Object.keys(serverMultipliers).length > 0;
              mergedPresets[id] = {
                ...localPresets[id],
                ...data.presets[id],
                specialMultipliers: hasServerMultipliers ? serverMultipliers : (localMultipliers || defaultMultipliers)
              };
            });
            setBasketPresets(mergedPresets);
            saveToStorage(STORAGE_KEYS.BASKET_PRESETS, mergedPresets);
            // Apply preset of selected basket if present
            const currentPreset = mergedPresets[selectedBasketId];
            if (currentPreset) {
              const sm = currentPreset.specialMultipliers;
              // 🔴 修复：空对象 {} 是 truthy，需显式检查 key 数量
              if (sm && Object.keys(sm).length > 0) {
                setSpecialMultipliers(sm);
              }
              if (currentPreset.commissionRate !== undefined) {
                setCommissionRate(currentPreset.commissionRate);
              }
            }
          }
          hasPresetsSyncedRef.current = true;
        })
        .catch(err => {
          console.error('Initial presets sync failed:', err);
          hasPresetsSyncedRef.current = true; // Allow local updates even if load failed
        });

      // Fetch user quick phrases from database
      fetch('/api/quick-phrases')
        .then(res => {
          if (res.ok) return res.json();
          throw new Error('Quick phrases fetch failed');
        })
        .then(data => {
          if (data.phrases) {
            setQuickPhrases(data.phrases);
          }
        })
        .catch(err => {
          console.error('Initial quick phrases sync failed:', err);
        });

      // Fetch user text replacements from database
      fetch('/api/text-replacements')
        .then(res => {
          if (res.ok) return res.json();
          throw new Error('Text replacements fetch failed');
        })
        .then(data => {
          if (data.replacements) {
            setTextReplacements(data.replacements);
          }
        })
        .catch(err => {
          console.error('Initial text replacements sync failed:', err);
        });
    } else {
      hasSyncedRef.current = false;
      hasPresetsSyncedRef.current = false;
      hasPendingSyncedRef.current = false;
      if (!authLoading) {
        setConfirmedBets([]);
        setAllPendingBets({});
        setBasketPresets({});
        localStorage.removeItem(STORAGE_KEYS.BASKET_PRESETS);
        setSpecialMultipliers(defaultMultipliers);
        setCommissionRate(4);
        setQuickPhrases([]);
        setTextReplacements([]);
      }
    }
  }, [user?.id, authLoading]);

  // 2. Post-changes Sync: 禁用自动批量同步，改用增量同步（防止数据丢失）
  // 注意：批量同步已改为安全的合并模式，但为了性能和安全，前端应使用增量更新
  // 批量同步接口保留用于初始化和数据修复场景
  useEffect(() => {
    // 暂时禁用自动批量同步，避免数据丢失风险
    // 新增/修改/删除注单时，通过专用接口进行增量同步
    // 如需强制同步所有数据，可在用户设置中提供"手动同步"功能

    // 原代码（已禁用）：
    // if (user && hasSyncedRef.current) {
    //   if (skipNextSyncPostRef.current) {
    //     skipNextSyncPostRef.current = false;
    //     return;
    //   }
    //   fetch('/api/sync/bets', {
    //     method: 'POST',
    //     headers: { 'Content-Type': 'application/json' },
    //     body: JSON.stringify({ bets: confirmedBets })
    //   })
    //     .then(res => {
    //       if (!res.ok) console.error('Failed to auto-sync bets to database');
    //     })
    //     .catch(err => console.error('Sync bets request error:', err));
    // }
  }, [confirmedBets, user?.id]);

  // 3. Post-presets Sync: Whenever basketPresets changes, push to database if logged in and initialized
  useEffect(() => {
    if (user && hasPresetsSyncedRef.current) {
      fetch('/api/sync/presets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ presets: basketPresets })
      })
        .then(res => {
          if (!res.ok) console.error('Failed to auto-sync presets to database');
        })
        .catch(err => console.error('Sync presets request error:', err));
    }
  }, [basketPresets, user?.id]);

  // Batch Import state
  const [batchRows, setBatchRows] = useState<BatchImportEntry[]>([]);
  const [batchDefaultLotteryType, setBatchDefaultLotteryType] = useState<string>('');

  // 🔴 稳定引用的批量行操作回调：供 memo 化的 BatchImportRow 做浅比较跳过无关行重渲
  const handleBatchRowUpdate = useCallback((rowId: string, content: string) => {
    setBatchRows((prev: BatchImportEntry[]) => prev.map((r: BatchImportEntry) => r.id === rowId ? { ...r, content } : r));
  }, []);
  const handleBatchRowInsert = useCallback((rowId: string) => {
    setBatchRows((prev: BatchImportEntry[]) => {
      const idx = prev.findIndex((r: BatchImportEntry) => r.id === rowId);
      const next = [...prev];
      next.splice(idx + 1, 0, {
        id: Math.random().toString(36).substr(2, 9),
        content: ''
      });
      return next;
    });
  }, []);
  const handleBatchRowDelete = useCallback((rowId: string) => {
    setBatchRows((prev: BatchImportEntry[]) => prev.filter((r: BatchImportEntry) => r.id !== rowId));
  }, []);

  // WeChat Import state
  const [wechatRows, setWechatRows] = useState<WechatImportEntry[]>([]);
  // 🔴 新增：未识别彩种默认使用新澳的开关
  const [useDefaultLotteryType, setUseDefaultLotteryType] = useState(false);
  const handleWechatRowUpdate = useCallback((rowId: string, content: string) => {
    setWechatRows((prev) => prev.map((r) => r.id === rowId ? { ...r, content } : r));
  }, []);
  const handleWechatRowInsert = useCallback((rowId: string) => {
    setWechatRows((prev) => {
      const idx = prev.findIndex((r) => r.id === rowId);
      const next = [...prev];
      next.splice(idx + 1, 0, { id: Math.random().toString(36).substr(2, 9), content: '' });
      return next;
    });
  }, []);
  const handleWechatRowDelete = useCallback((rowId: string) => {
    setWechatRows((prev) => prev.filter((r) => r.id !== rowId));
  }, []);

  // Filter confirmed bets by selected basket
  const filteredConfirmedBets = useMemo(() => {
    return confirmedBets.filter(bet => bet.basketId === selectedBasketId);
  }, [confirmedBets, selectedBasketId]);

  const [todayBeijing, setTodayBeijing] = useState(() => getBeijingDateString(Date.now()));

  useEffect(() => {
    const interval = setInterval(() => {
      const current = getBeijingDateString(Date.now());
      if (current !== todayBeijing) {
        setTodayBeijing(current);
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [todayBeijing]);

  // Split bets into Today and Past
  const todayBets = useMemo(() => {
    return filteredConfirmedBets
      .filter(o => getBeijingDateString(o.timestamp) === todayBeijing)
      .sort((a, b) => a.timestamp - b.timestamp); // Chronological (oldest first)
  }, [filteredConfirmedBets, todayBeijing]);

  const pastBets = useMemo(() => filteredConfirmedBets.filter(o => getBeijingDateString(o.timestamp) !== todayBeijing), [filteredConfirmedBets, todayBeijing]);

  const confirmScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (currentPage === 'confirm' && confirmScrollRef.current) {
      // Small timeout to ensure DOM is updated
      setTimeout(() => {
        if (confirmScrollRef.current) {
          confirmScrollRef.current.scrollTop = confirmScrollRef.current.scrollHeight;
        }
      }, 50);
    }
  }, [currentPage]);

  // Group past bets by date
  const groupedPastBets = useMemo(() => {
    const groups: Record<string, ConfirmedBet[]> = {};
    pastBets.forEach(bet => {
      const date = getBeijingDateString(bet.timestamp);
      if (!groups[date]) groups[date] = [];
      groups[date].push(bet);
    });
    // Sort items within each date by chronological
    Object.keys(groups).forEach(date => {
      groups[date].sort((a, b) => a.timestamp - b.timestamp);
    });
    return groups;
  }, [pastBets]);

  // 性能优化：预先构建注单索引映射，避免渲染时重复执行 indexOf 查找
  // 将 O(n) 查找优化为 O(1) 查找，解决大量历史注单展开卡顿问题
  const betIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    confirmedBets.forEach((bet, index) => {
      map.set(bet.id, index);
    });
    return map;
  }, [confirmedBets]);

  // 🔴 微信导入预览数据（供下单页各区域实时展示）— 必须在 cumulativeAmounts 等 useMemo 之前定义
  const wechatPreviewItems = useMemo(() => {
    if (wechatRows.length === 0) return [];
    const wechatDefaultType = useDefaultLotteryType ? '新澳' : '';
    return wechatRows.flatMap(row => {
      const result = cachedParseMultiLotteryInput(row.content, textReplacements);
      return result.segments.flatMap(seg => {
        const lType = seg.lotteryType || wechatDefaultType;
        if (!lType) return [];
        return (seg.parsed.items || []).map(item => ({
          ...item,
          lotteryType: lType,
          text: item.text.startsWith('【') ? item.text : `【${lType}】${item.text}`,
        }));
      });
    });
  }, [wechatRows, useDefaultLotteryType, textReplacements]);

  // DERIVED: Cumulative amounts from pending, today's confirmed bets, and wechat preview
  const cumulativeAmounts = useMemo(() => {
    const totals: Record<number, number> = {};
    const allTodayItems = [...pendingBets, ...todayBets.flatMap(b => b.items || []), ...wechatPreviewItems];
    allTodayItems.forEach(item => {
      (Object.entries(item.numberDeltas) as [string, number][]).forEach(([num, amt]) => {
        const n = Number(num);
        totals[n] = (totals[n] || 0) + amt;
      });
    });
    return totals;
  }, [pendingBets, todayBets, wechatPreviewItems]);

  const flatNumberCumulativeAmounts = useMemo(() => {
    const totals: Record<number, number> = {};
    const allTodayItems = [...pendingBets, ...todayBets.flatMap(b => b.items || []), ...wechatPreviewItems];
    allTodayItems.forEach(item => {
      (Object.entries(item.flatNumberDeltas || {}) as [string, number][]).forEach(([num, amt]) => {
        const n = Number(num);
        totals[n] = (totals[n] || 0) + amt;
      });
    });
    return totals;
  }, [pendingBets, todayBets, wechatPreviewItems]);

  const zodiacCumulativeAmounts = useMemo(() => {
    const totals: Record<string, number> = {};
    const allTodayItems = [...pendingBets, ...todayBets.flatMap(b => b.items || []), ...wechatPreviewItems];
    allTodayItems.forEach(item => {
      (Object.entries(item.zodiacDeltas) as [string, number][]).forEach(([z, amt]) => {
        totals[z] = (totals[z] || 0) + amt;
      });
    });
    return totals;
  }, [pendingBets, todayBets, wechatPreviewItems]);

  const teXiaoCumulativeAmounts = useMemo(() => {
    const totals: Record<string, number> = {};
    const allTodayItems = [...pendingBets, ...todayBets.flatMap(b => b.items || []), ...wechatPreviewItems];
    allTodayItems.forEach(item => {
      (Object.entries(item.teXiaoDeltas || {}) as [string, number][]).forEach(([z, amt]) => {
        totals[z] = (totals[z] || 0) + amt;
      });
    });
    return totals;
  }, [pendingBets, todayBets, wechatPreviewItems]);

  const tailCumulativeAmounts = useMemo(() => {
    const totals: Record<number, number> = {};
    const allTodayItems = [...pendingBets, ...todayBets.flatMap(b => b.items || []), ...wechatPreviewItems];
    allTodayItems.forEach(item => {
      (Object.entries(item.tailDeltas || {}) as [string, number][]).forEach(([tail, amt]) => {
        const t = Number(tail);
        totals[t] = (totals[t] || 0) + amt;
      });
    });
    return totals;
  }, [pendingBets, todayBets, wechatPreviewItems]);

  const zodiacBetTotal = useMemo(() =>
    (Object.values(zodiacCumulativeAmounts) as number[]).reduce((s, v) => s + v, 0)
  , [zodiacCumulativeAmounts]);

  const tailBetTotal = useMemo(() =>
    (Object.values(tailCumulativeAmounts) as number[]).reduce((s, v) => s + v, 0)
  , [tailCumulativeAmounts]);

  const multiZodiacBetTotal = useMemo(() => {
    const allTodayItems = [...pendingBets, ...todayBets.flatMap(b => b.items || []), ...wechatPreviewItems];
    return allTodayItems.reduce((sum, item) =>
      sum + (item.multiZodiacDeltas || []).reduce((s, b) => s + b.amount, 0)
    , 0);
  }, [pendingBets, todayBets, wechatPreviewItems]);

  const currentPendingTotal = useMemo(() => pendingBets.reduce((sum, item) => sum + item.total, 0), [pendingBets]);

  const top5Numbers = useMemo(() => {
    const entries = (Object.entries(cumulativeAmounts) as [string, number][])
      .filter(([_, val]) => val > 0)
      .map(([num, val]) => ({ num: Number(num), val }));
    if (entries.length === 0) return new Set<number>();
    entries.sort((a, b) => b.val - a.val || a.num - b.num);
    return new Set(entries.slice(0, 5).map(e => e.num));
  }, [cumulativeAmounts]);

  // Manual entry state
  const [isAddingManual, setIsAddingManual] = useState(false);
  const [manualContent, setManualContent] = useState('');
  const [manualTotal, setManualTotal] = useState<number | ''>('');

  // Folding state for today's orders
  const [isTodayExpanded, setIsTodayExpanded] = useState(true);
  const [isPendingExpanded, setIsPendingExpanded] = useState(false);
  const [isCombinationExpanded, setIsCombinationExpanded] = useState(false);
  const inputScrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Folding state for past orders (per date)
  const [expandedDates, setExpandedDates] = useState<Record<string, boolean>>({});

  const getExpandedKey = (date: string) => `${selectedBasketId}_${date}`;

  const toggleDateExpansion = (date: string) => {
    const key = getExpandedKey(date);
    setExpandedDates(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Editing state for confirmed bets
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [editingTotal, setEditingTotal] = useState<number | ''>('');
  const [editingWinType, setEditingWinType] = useState('');
  const [editingWinAmount, setEditingWinAmount] = useState<number | ''>('');
  const scrollPositions = useRef<Record<string, number>>({});
  const handleScrollSave = (id: string) => (e: React.UIEvent<HTMLDivElement>) => {
    scrollPositions.current[`${currentPage}-${id}`] = e.currentTarget.scrollTop;
  };

  useEffect(() => {
    // Small delay to ensure DOM is rendered before restoring scroll
    const timer = setTimeout(() => {
      const savedKeys = Object.keys(scrollPositions.current).filter(k => k.startsWith(`${currentPage}-`));
      savedKeys.forEach(key => {
        const id = key.replace(`${currentPage}-`, '');
        const el = document.getElementById(id);
        if (el) {
          el.scrollTop = scrollPositions.current[key];
        }
      });
    }, 50);
    return () => clearTimeout(timer);
  }, [currentPage]);

  const [editingLotteryType, setEditingLotteryType] = useState('');

  const [drawNumbers, setDrawNumbers] = useState<Record<string, (number | '')[]>>(() => {
    const defaultDraws = lotteryTypes.reduce((acc, type) => ({ ...acc, [type]: Array(7).fill('') }), {});
    const savedDraws = loadFromStorage(STORAGE_KEYS.DRAW_NUMBERS, defaultDraws);
    return { ...defaultDraws, ...savedDraws };
  });

  const [isDrawLocked, setIsDrawLocked] = useState<Record<string, boolean>>(() => {
    const defaultLocked = lotteryTypes.reduce((acc: Record<string, boolean>, type) => ({ ...acc, [type]: false }), {});
    const savedLocked = loadFromStorage(STORAGE_KEYS.IS_DRAW_LOCKED, defaultLocked);
    return { ...defaultLocked, ...savedLocked };
  });

  const [fetchingDraw, setFetchingDraw] = useState<Record<string, boolean>>({});
  const [drawFetchPreview, setDrawFetchPreview] = useState<{
    type: string;
    numbers: number[];
    issueName: string;
    date: string;
    isYesterday: boolean;
  } | null>(null);

  const handleFetchDraw = useCallback(async (type: string) => {
    setFetchingDraw(prev => ({ ...prev, [type]: true }));
    try {
      const res = await fetch(`/api/draw/fetch?type=${encodeURIComponent(type)}`);
      const data = await res.json();
      if (data.success) {
        setDrawFetchPreview({ type, numbers: data.numbers, issueName: data.issueName, date: data.date, isYesterday: false });
      } else if (data.noDrawToday) {
        setDrawFetchPreview({ type, numbers: data.numbers, issueName: data.issueName, date: data.lastDate, isYesterday: true });
      } else {
        window.alert(data.message || '获取失败，请手动录入');
      }
    } catch {
      window.alert('网络异常，请稍后重试');
    } finally {
      setFetchingDraw(prev => ({ ...prev, [type]: false }));
    }
  }, []);

  // 🔴 性能优化：预计算各彩种的中奖派生值（每期开奖只算一次，渲染时直接读取）
  // 键为彩种名，值包含 renderBetContent 和 checkIsWinner 所需的全部上下文派生数据
  const winningContextCache = useMemo(() => {
    const cache: Record<string, {
      drawNums: (number | '')[];
      isLocked: boolean;
      normalNums: (number | '')[];
      specialNum: number | '';
      winningZodiacsNormal: string[];
      winningZodiacSpecial: string;
      winningTails: number[];
      specialTail: number;
      normalNumsList: number[];
    }> = {};
    for (const lotteryType of Object.keys(drawNumbers)) {
      const drawNums = drawNumbers[lotteryType] || [];
      const normalNums = drawNums.slice(0, 6);
      const specialNum = drawNums[6];
      cache[lotteryType] = {
        drawNums,
        isLocked: !!isDrawLocked[lotteryType],
        normalNums,
        specialNum,
        winningZodiacsNormal: normalNums
          .filter(n => n !== '' && n !== undefined && n !== null)
          .map(n => getZodiacFromNumber(n as number))
          .filter(Boolean) as string[],
        winningZodiacSpecial: specialNum !== '' && specialNum !== undefined && specialNum !== null ? getZodiacFromNumber(specialNum as number) : '',
        winningTails: drawNums
          .filter(n => n !== '' && n !== undefined && n !== null)
          .map(n => (n as number) % 10),
        specialTail: specialNum !== '' && specialNum !== undefined && specialNum !== null ? (specialNum as number) % 10 : -1,
        normalNumsList: normalNums.filter(n => n !== '' && n !== undefined && n !== null) as number[],
      };
    }
    return cache;
  }, [drawNumbers, isDrawLocked]);


  const batchTotals = useMemo(() => {
    // stamp 随开奖/赔率/默认彩种/替换规则变化，确保缓存在上下文变化时失效
    const stamp = batchDefaultLotteryType + '|' + JSON.stringify(drawNumbers) + '|' + JSON.stringify(specialMultipliers) + '|' + textReplacements.length;
    let totalBet = 0;
    let totalWin = 0;

    batchRows.forEach(row => {
      const cached = getCachedRowTotals(stamp, row.content);
      if (cached) {
        totalBet += cached.bet;
        totalWin += cached.win;
        return;
      }

      let rowBet = 0;
      let rowWin = 0;
      const result = cachedParseMultiLotteryInput(row.content, textReplacements);
      result.segments.forEach(seg => {
        rowBet += seg.parsed.items.reduce((sum, item) => sum + item.total, 0);
        const lType = seg.lotteryType || batchDefaultLotteryType;
        const draws = drawNumbers[lType];
        if (draws && draws.length === 7 && draws.every((n: number | '') => n !== '')) {
          seg.parsed.items.forEach(item => {
            const win = calculateWinAmount(
              item.numberDeltas || {},
              item.flatNumberDeltas || {},
              item.zodiacDeltas || {},
              item.teXiaoDeltas || {},
              item.tailDeltas || {},
              item.multiZodiacBets || [],
              item.sixZodiacBets || [],
              item.fiveZodiacBets || [],
              item.fourZodiacBets || [],
              item.multiTailBets || [],
              item.notInBets || [],
              item.combinationWinBets || [],
              item.specialAttributeDeltas || {},
              draws,
              lType,
              specialMultipliers,
              item.position // 🔴 新增：传递正码定位位置
            );
            rowWin += win || 0;
          });
        }
      });
      setCachedRowTotals(stamp, row.content, { bet: rowBet, win: rowWin });
      totalBet += rowBet;
      totalWin += rowWin;
    });

    return { totalBet, totalWin };
  }, [batchRows, batchDefaultLotteryType, drawNumbers, specialMultipliers, textReplacements]);

  // 🔴 新增：微信导入页测算总中奖
  const wechatTotals = useMemo(() => {
    const wechatDefaultType = useDefaultLotteryType ? '新澳' : '';
    const stamp = wechatDefaultType + '|' + JSON.stringify(drawNumbers) + '|' + JSON.stringify(specialMultipliers) + '|' + textReplacements.length;
    let totalBet = 0;
    let totalWin = 0;

    wechatRows.forEach(row => {
      const cached = getCachedRowTotals(stamp, row.content);
      if (cached) {
        totalBet += cached.bet;
        totalWin += cached.win;
        return;
      }

      let rowBet = 0;
      let rowWin = 0;
      const result = cachedParseMultiLotteryInput(row.content, textReplacements);
      result.segments.forEach(seg => {
        rowBet += seg.parsed.items.reduce((sum, item) => sum + item.total, 0);
        const lType = seg.lotteryType || wechatDefaultType;
        const draws = drawNumbers[lType];
        if (draws && draws.length === 7 && draws.every((n: number | '') => n !== '')) {
          seg.parsed.items.forEach(item => {
            const win = calculateWinAmount(
              item.numberDeltas || {},
              item.flatNumberDeltas || {},
              item.zodiacDeltas || {},
              item.teXiaoDeltas || {},
              item.tailDeltas || {},
              item.multiZodiacBets || [],
              item.sixZodiacBets || [],
              item.fiveZodiacBets || [],
              item.fourZodiacBets || [],
              item.multiTailBets || [],
              item.notInBets || [],
              item.combinationWinBets || [],
              item.specialAttributeDeltas || {},
              draws,
              lType,
              specialMultipliers,
              item.position
            );
            rowWin += win || 0;
          });
        }
      });
      setCachedRowTotals(stamp, row.content, { bet: rowBet, win: rowWin });
      totalBet += rowBet;
      totalWin += rowWin;
    });

    return { totalBet, totalWin };
  }, [wechatRows, useDefaultLotteryType, drawNumbers, specialMultipliers, textReplacements]);

  // 🔴 新增：微信导入预览数据（供下单页实时展示）
  const todayTotalWin = useMemo(() => {
    return todayBets.reduce((sum, order) => {
      // If manualWinAmount is set, use it
      if (order.manualWinAmount !== undefined) {
        return sum + order.manualWinAmount;
      }
      const orderWin = (order.items || []).reduce((itemSum, item) => {
        const win = calculateWinAmount(
          item.numberDeltas,
          item.flatNumberDeltas || {},
          item.zodiacDeltas,
          item.teXiaoDeltas || {},
          item.tailDeltas,
          item.multiZodiacDeltas,
          item.sixZodiacDeltas,
          item.fiveZodiacDeltas,
          item.fourZodiacDeltas,
          item.multiTailDeltas,
          item.notInDeltas,
          item.combinationWinDeltas || [],
          item.specialAttributeDeltas || {},
          drawNumbers[item.lotteryType],
          item.lotteryType,
          specialMultipliers,
          item.position // 🔴 新增：传递正码定位位置
        );
        return itemSum + (win || 0);
      }, 0);
      return sum + orderWin;
    }, 0);
  }, [todayBets, drawNumbers, specialMultipliers]);

  // Auto-freeze past bets after 5:00 AM local time the next day
  useEffect(() => {
    const checkAndFreezeBets = () => {
      const now = Date.now();
      let hasUpdates = false;

      const updatedBets = confirmedBets.map(order => {
        if (order.isFrozen) return order;

        const freezeTime = getFreezeTimestamp(order.timestamp);
        if (now >= freezeTime) {
          hasUpdates = true;

          const calculatedWin = (order.items || []).reduce((sum, item) => {
            const win = calculateWinAmount(
              item.numberDeltas,
              item.flatNumberDeltas || {},
              item.zodiacDeltas,
              item.teXiaoDeltas || {},
              item.tailDeltas,
              item.multiZodiacDeltas,
              item.sixZodiacDeltas,
              item.fiveZodiacDeltas,
              item.fourZodiacDeltas,
              item.multiTailDeltas,
              item.notInDeltas,
              item.combinationWinDeltas || [],
              item.specialAttributeDeltas || {},
              drawNumbers[item.lotteryType],
              item.lotteryType,
              specialMultipliers,
              item.position // 🔴 新增：传递正码定位位置
            );
            return sum + (win || 0);
          }, 0);

          const calculatedType = (() => {
            const winDetailsMap = (order.items || []).reduce((acc, item) => {
              const details = getWinningDetails(
                item.numberDeltas,
                item.flatNumberDeltas || {},
                item.zodiacDeltas,
                item.teXiaoDeltas || {},
                item.tailDeltas,
                item.multiZodiacDeltas,
                item.sixZodiacDeltas,
                item.fiveZodiacDeltas,
                item.fourZodiacDeltas,
                item.multiTailDeltas,
                item.notInDeltas,
                item.combinationWinDeltas || [],
                item.specialAttributeDeltas || {},
                drawNumbers[item.lotteryType],
                item.position // 🔴 新增：传递正码定位位置
              );
              Object.entries(details).forEach(([type, amt]) => {
                acc[type] = (acc[type] || 0) + amt;
              });
              return acc;
            }, {} as Record<string, number>);
            return Object.entries(winDetailsMap).map(([type, sum]) => `${type}${sum}`).join(' ');
          })();

          return {
            ...order,
            frozenWinAmount: calculatedWin,
            frozenWinType: calculatedType,
            isFrozen: true
          };
        }
        return order;
      });

      if (hasUpdates) {
        setConfirmedBets(updatedBets);
      }
    };

    checkAndFreezeBets();
    const timer = setInterval(checkAndFreezeBets, 60000);
    return () => clearInterval(timer);
  }, [confirmedBets, drawNumbers, specialMultipliers]);

  // Sync allPendingBets to server and localStorage
  useEffect(() => {
    if (user && hasPendingSyncedRef.current) {
      // Save to server
      fetch('/api/pending-bets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ allPendingBets })
      }).catch(err => console.error('Save pending bets to server failed:', err));

      // Save to localStorage as backup
      const localKey = getStorageKey(STORAGE_KEYS.ALL_PENDING_BETS, user.id);
      saveToStorage(localKey, allPendingBets);
    }
  }, [allPendingBets, user]);

  // Prevent accidental refresh if there are pending bets
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (pendingBets.length > 0) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [pendingBets]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.DRAW_NUMBERS, drawNumbers);
  }, [drawNumbers]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.IS_DRAW_LOCKED, isDrawLocked);
  }, [isDrawLocked]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.SELECTED_LOTTERY_TYPE, selectedLotteryType);
  }, [selectedLotteryType]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.IS_LOTTERY_TYPE_LOCKED, isLotteryTypeLocked);
  }, [isLotteryTypeLocked]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.SPECIAL_MULTIPLIERS, specialMultipliers);
  }, [specialMultipliers]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.COMMISSION_RATE, commissionRate);
  }, [commissionRate]);

  // Load correct presets whenever switching baskets
  useEffect(() => {
    const preset = basketPresets[selectedBasketId];
    if (preset) {
      // 🔴 修复：空对象 {} 是 truthy，需显式检查 key 数量，避免空对象覆盖掉正常状态
      if (preset.specialMultipliers && Object.keys(preset.specialMultipliers).length > 0) {
        setSpecialMultipliers(preset.specialMultipliers);
      } else {
        // specialMultipliers 为空/缺失，用默认值填充并写回（同时修复服务器端脏数据）
        handleUpdateSpecialMultipliers(defaultMultipliers);
      }
      if (preset.commissionRate !== undefined) {
        setCommissionRate(preset.commissionRate);
      }
    } else {
      // preset 完全不存在（篮子从未配置过）才重置为默认值
      setSpecialMultipliers(defaultMultipliers);
      setCommissionRate(4);
    }
  }, [selectedBasketId, basketPresets, defaultMultipliers]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.SELECTED_BASKET_ID, selectedBasketId);
  }, [selectedBasketId]);

  // Effect to handle simultaneous filters
  useEffect(() => {
    if (oddEvenFilter === null && colorFilter === null && sizeFilter === null && domesticWildFilter === null && maleFemaleFilter === null && heavenEarthFilter === null && luckyUnluckyFilter === null && sumOddEvenFilter === null && fiveElementFilter === null) {
      // If no filters, don't clear manual selections unless they were set by filters
      // Actually, it's better to just clear if all filters are off to match user expectation of "reset"
      return;
    }

    let filtered = [...numbers];

    if (oddEvenFilter === 'odd') {
      filtered = filtered.filter(n => n % 2 !== 0);
    } else if (oddEvenFilter === 'even') {
      filtered = filtered.filter(n => n % 2 === 0);
    }

    if (colorFilter === 'red') {
      filtered = filtered.filter(n => redNumbers.includes(n));
    } else if (colorFilter === 'green') {
      filtered = filtered.filter(n => greenNumbers.includes(n));
    } else if (colorFilter === 'blue') {
      filtered = filtered.filter(n => blueNumbers.includes(n));
    }

    if (sizeFilter === 'small') {
      filtered = filtered.filter(n => n >= 1 && n <= 24);
    } else if (sizeFilter === 'big') {
      filtered = filtered.filter(n => n >= 25 && n <= 49);
    }

    if (domesticWildFilter === 'domestic') {
      filtered = filtered.filter(n => domesticZodiacs.includes(getZodiacFromNumber(n)));
    } else if (domesticWildFilter === 'wild') {
      filtered = filtered.filter(n => wildZodiacs.includes(getZodiacFromNumber(n)));
    }

    if (maleFemaleFilter === 'male') {
      filtered = filtered.filter(n => maleZodiacs.includes(getZodiacFromNumber(n)));
    } else if (maleFemaleFilter === 'female') {
      filtered = filtered.filter(n => femaleZodiacs.includes(getZodiacFromNumber(n)));
    }

    if (heavenEarthFilter === 'heaven') {
      filtered = filtered.filter(n => heavenZodiacs.includes(getZodiacFromNumber(n)));
    } else if (heavenEarthFilter === 'earth') {
      filtered = filtered.filter(n => earthZodiacs.includes(getZodiacFromNumber(n)));
    }

    if (luckyUnluckyFilter === 'lucky') {
      filtered = filtered.filter(n => luckyZodiacs.includes(getZodiacFromNumber(n)));
    } else if (luckyUnluckyFilter === 'unlucky') {
      filtered = filtered.filter(n => unluckyZodiacs.includes(getZodiacFromNumber(n)));
    }

    if (sumOddEvenFilter === 'odd') {
      filtered = filtered.filter(n => isSumOdd(n));
    } else if (sumOddEvenFilter === 'even') {
      filtered = filtered.filter(n => isSumEven(n));
    }

    if (fiveElementFilter) {
      filtered = filtered.filter(n => fiveElements[fiveElementFilter].includes(n));
    }

    setSelectedNumbers(new Set(filtered));
  }, [oddEvenFilter, colorFilter, sizeFilter, domesticWildFilter, maleFemaleFilter, heavenEarthFilter, luckyUnluckyFilter, sumOddEvenFilter, fiveElementFilter]);

  const toggleNumber = (num: number) => {
    const newSelected = new Set(selectedNumbers);
    if (newSelected.has(num)) {
      newSelected.delete(num);
    } else {
      newSelected.add(num);
    }
    setSelectedNumbers(newSelected);
    // Keep focus on amount input
    amountInputRef.current?.focus();
  };

  const selectZodiacColumn = (index: number) => {
    const newSelected = new Set(selectedNumbers);
    const columnNumbers: number[] = [];
    for (let i = index + 1; i <= 49; i += 12) {
      columnNumbers.push(i);
    }

    const allSelected = columnNumbers.every(num => selectedNumbers.has(num));

    if (allSelected) {
      columnNumbers.forEach(num => newSelected.delete(num));
    } else {
      columnNumbers.forEach(num => newSelected.add(num));
    }
    setSelectedNumbers(newSelected);
    // Keep focus on amount input
    amountInputRef.current?.focus();
  };

  const clearAllSelections = () => {
    setSelectedNumbers(new Set());
    amountInputRef.current?.focus();
  };

  const toggleOddEven = () => {
    const oddNumbers = numbers.filter(n => n % 2 !== 0);
    const evenNumbers = numbers.filter(n => n % 2 === 0);

    const isCurrentlyOdd = selectedNumbers.size === oddNumbers.length &&
                           oddNumbers.every(n => selectedNumbers.has(n));

    if (isCurrentlyOdd) {
      setSelectedNumbers(new Set(evenNumbers));
    } else {
      setSelectedNumbers(new Set(oddNumbers));
    }
    // Keep focus on amount input
    amountInputRef.current?.focus();
  };

  // Quick Phrases handlers
  const handleAddQuickPhrase = async (text: string): Promise<void> => {
    try {
      const res = await fetch('/api/quick-phrases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || '添加失败');
      }

      const data = await res.json();
      setQuickPhrases(prev => [...prev, data.phrase]);
    } catch (err: any) {
      throw new Error(err.message || '添加常用词失败');
    }
  };

  const handleUpdateQuickPhrase = async (id: string, text: string): Promise<void> => {
    try {
      const res = await fetch(`/api/quick-phrases/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || '更新失败');
      }

      setQuickPhrases(prev => prev.map(p => p.id === id ? { ...p, text } : p));
    } catch (err: any) {
      throw new Error(err.message || '更新常用词失败');
    }
  };

  const handleDeleteQuickPhrase = async (id: string): Promise<void> => {
    try {
      const res = await fetch(`/api/quick-phrases/${id}`, {
        method: 'DELETE'
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || '删除失败');
      }

      setQuickPhrases(prev => prev.filter(p => p.id !== id));
    } catch (err: any) {
      throw new Error(err.message || '删除常用词失败');
    }
  };

  const handleReorderQuickPhrases = async (reordered: QuickPhrase[]): Promise<void> => {
    const previous = quickPhrases;
    setQuickPhrases(reordered);

    try {
      const res = await fetch('/api/quick-phrases/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: reordered.filter(p => !p.isSystem).map(p => p.id) })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || '排序失败');
      }
    } catch (err: any) {
      setQuickPhrases(previous);
      throw new Error(err.message || '保存常用词排序失败');
    }
  };

  // Text Replacements handlers
  const handleAddTextReplacement = async (fromText: string, toText: string): Promise<void> => {
    try {
      const res = await fetch('/api/text-replacements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fromText, toText })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || '添加失败');
      }

      const data = await res.json();
      setTextReplacements(prev => [...prev, data.replacement]);

      // 如果有冲突信息，在error对象中携带
      if (data.conflicts && data.conflicts.length > 0) {
        const err: any = new Error('添加成功，但检测到潜在冲突');
        err.conflicts = data.conflicts;
        throw err;
      }
    } catch (err: any) {
      throw err; // 将冲突信息传递给组件
    }
  };

  const handleUpdateTextReplacement = async (id: string, updates: Partial<TextReplacement>): Promise<void> => {
    try {
      const res = await fetch(`/api/text-replacements/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || '更新失败');
      }

      setTextReplacements(prev => prev.map(r =>
        r.id === id ? { ...r, ...updates } : r
      ));
    } catch (err: any) {
      throw new Error(err.message || '更新替换规则失败');
    }
  };

  const handleDeleteTextReplacement = async (id: string): Promise<void> => {
    try {
      const res = await fetch(`/api/text-replacements/${id}`, {
        method: 'DELETE'
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || '删除失败');
      }

      setTextReplacements(prev => prev.filter(r => r.id !== id));
    } catch (err: any) {
      throw new Error(err.message || '删除替换规则失败');
    }
  };

  // Add to pending bets list
  const handleAddToPending = () => {
    if (mergedParsedData.errors.length > 0) {
      alert(mergedParsedData.errors.join('\n'));
      return;
    }

    const itemsToAdd: BetOrder[] = [];
    const newZodiacBetAmounts = { ...zodiacBetAmounts };
    
    let hasAction = false;

    // 1. Handle text input (Numbers, Zodiacs and Tails)
    if (inputText.trim()) {
      const { segments } = parseMultiLotteryInput(inputText, textReplacements);
      
      segments.forEach(seg => {
        const p = seg.parsed;
        const lotteryType = isLotteryTypeLocked ? selectedLotteryType : (seg.lotteryType || selectedLotteryType);
        
        // Process granular items for splitting
        p.items.forEach(item => {
          itemsToAdd.push({
            id: Math.random().toString(36).substr(2, 9),
            text: item.text,
            numberDeltas: item.numberDeltas,
            flatNumberDeltas: item.flatNumberDeltas,
            zodiacDeltas: item.zodiacDeltas,
            teXiaoDeltas: item.teXiaoDeltas,
            tailDeltas: item.tailDeltas,
            specialAttributeDeltas: item.specialAttributeDeltas,
            multiZodiacDeltas: [...item.multiZodiacBets],
            sixZodiacDeltas: [...item.sixZodiacBets],
            fiveZodiacDeltas: [...item.fiveZodiacBets],
            fourZodiacDeltas: [...item.fourZodiacBets],
            multiTailDeltas: [...item.multiTailBets],
            notInDeltas: [...item.notInBets],
            combinationWinDeltas: [...item.combinationWinBets],
            position: item.position, // 🔴 新增：传递正码定位位置
            total: item.total,
            lotteryType,
            timestamp: Date.now()
          });
          hasAction = true;
        });
      });
    }

    // 2. Handle manually selected numbers (that aren't already in mergedParsedData.bets)
    if (selectedNumbers.size > 0 && amount !== '') {
      if (amount < 0) {
        alert('金额不能为负数');
        return;
      }
      
      const processedNums = new Set([
        ...Object.keys(mergedParsedData.bets).map(Number),
        ...Object.keys(mergedParsedData.flatBets).map(Number),
        ...mergedParsedData.combinationWinBets.flatMap(bet => bet.numbers),
        ...mergedParsedData.notInBets.flatMap(bet => bet.numbers)
      ]);
      const manualNums = [...selectedNumbers].filter(n => !processedNums.has(n));
      
      if (manualNums.length > 0) {
        const numberDeltas: Record<number, number> = {};
        let addedTotal = 0;
        
        manualNums.forEach(num => {
          const amt = amount as number;
          numberDeltas[num] = amt;
          addedTotal += amt;
        });

        const sortedNums = manualNums.sort((a, b) => a - b);
        itemsToAdd.push({
          id: Math.random().toString(36).substr(2, 9),
          text: `${sortedNums.map(n => formatNumber(n)).join('，')}各号下单${amount}元`,
          numberDeltas,
          flatNumberDeltas: {},
          zodiacDeltas: {},
          teXiaoDeltas: {},
          tailDeltas: {},
          specialAttributeDeltas: {},
          multiZodiacDeltas: [],
          sixZodiacDeltas: [],
          fiveZodiacDeltas: [],
          fourZodiacDeltas: [],
          multiTailDeltas: [],
          notInDeltas: [],
          combinationWinDeltas: [],
          total: addedTotal,
          lotteryType: selectedLotteryType,
          timestamp: Date.now()
        });
        hasAction = true;
      }
    }

    // 3. Handle manual zodiac bets (that aren't already in mergedParsedData.zodiacBets)
    let hasNegativeZodiac = false;
    zodiacs.forEach(z => {
      const val = zodiacBetAmounts[z];
      const parsedVal = mergedParsedData.zodiacBets[z];
      
      if (val !== undefined && val !== '') {
        if (val < 0) {
          hasNegativeZodiac = true;
          return;
        }
        
        if (parsedVal !== undefined) return; 

        const zodiacDeltas = { [z]: val as number };
        newZodiacBetAmounts[z] = '';
        
        itemsToAdd.push({
          id: Math.random().toString(36).substr(2, 9),
          text: `平肖${z}下单${val}元`,
          numberDeltas: {},
          flatNumberDeltas: {},
          zodiacDeltas,
          teXiaoDeltas: {},
          tailDeltas: {},
          specialAttributeDeltas: {},
          multiZodiacDeltas: [],
          sixZodiacDeltas: [],
          fiveZodiacDeltas: [],
          fourZodiacDeltas: [],
          multiTailDeltas: [],
          notInDeltas: [],
          combinationWinDeltas: [],
          total: val as number,
          lotteryType: selectedLotteryType,
          timestamp: Date.now()
        });
        hasAction = true;
      }
    });

    if (hasNegativeZodiac) {
      alert('生肖金额不能为负数');
      return;
    }

    // 4. Handle manual tail bets (that aren't already in mergedParsedData.tailBets)
    let hasNegativeTail = false;
    const newTailBetAmounts = { ...tailBetAmounts };
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(t => {
      const val = tailBetAmounts[t];
      const parsedVal = mergedParsedData.tailBets[t];
      
      if (val !== undefined && val !== '') {
        if (val < 0) {
          hasNegativeTail = true;
          return;
        }
        
        if (parsedVal !== undefined) return; 

        const tailDeltas = { [t]: val as number };
        newTailBetAmounts[t] = '';
        
        itemsToAdd.push({
          id: Math.random().toString(36).substr(2, 9),
          text: `平${t}尾下单${val}元`,
          numberDeltas: {},
          flatNumberDeltas: {},
          zodiacDeltas: {},
          teXiaoDeltas: {},
          tailDeltas,
          specialAttributeDeltas: {},
          multiZodiacDeltas: [],
          sixZodiacDeltas: [],
          fiveZodiacDeltas: [],
          fourZodiacDeltas: [],
          multiTailDeltas: [],
          notInDeltas: [],
          combinationWinDeltas: [],
          total: val as number,
          lotteryType: selectedLotteryType,
          timestamp: Date.now()
        });
        hasAction = true;
      }
    });

    if (hasNegativeTail) {
      alert('尾数金额不能为负数');
      return;
    }

    // 5. Handle manual multi-zodiac bets
    if (multiZodiacSelection.length > 0) {
      if (multiZodiacSelection.length < 2) {
        alert('连肖至少选择2个生肖');
        return;
      }
      if (multiZodiacAmount === '' || multiZodiacAmount <= 0) {
        alert('请输入有效的连肖金额');
        return;
      }

      const multiZodiacDeltas = [{
        zodiacs: [...multiZodiacSelection],
        amount: multiZodiacAmount as number
      }];
      
      itemsToAdd.push({
        id: Math.random().toString(36).substr(2, 9),
        text: `${multiZodiacSelection.length}肖${multiZodiacSelection.join('')}下单${multiZodiacAmount}元`,
        numberDeltas: {},
        flatNumberDeltas: {},
        zodiacDeltas: {},
        teXiaoDeltas: {},
        tailDeltas: {},
        specialAttributeDeltas: {},
        multiZodiacDeltas,
        sixZodiacDeltas: [],
        fiveZodiacDeltas: [],
        fourZodiacDeltas: [],
        multiTailDeltas: [],
        notInDeltas: [],
        combinationWinDeltas: [],
        total: multiZodiacAmount as number,
        lotteryType: selectedLotteryType,
        timestamp: Date.now()
      });
      hasAction = true;
    }

    // 6. Handle text-parsed six-zodiac bets (REMOVED: Handled in step 1)

    // 6.5 Handle text-parsed five-zodiac bets (REMOVED: Handled in step 1)

    // 7. Handle text-parsed four-zodiac bets (REMOVED: Handled in step 1)

    // 8. Handle text-parsed x-not-in bets (REMOVED: Handled in step 1)

    if (hasAction) {
      const finalItemsToAdd = itemsToAdd.map(item => {
        const lotteryPrefix = `【${item.lotteryType}】`;
        return {
          ...item,
          text: item.text.startsWith('【') ? item.text : `${lotteryPrefix}${item.text}`
        };
      });
      
      setPendingBets(prev => [...prev, ...finalItemsToAdd]);
      setZodiacBetAmounts(newZodiacBetAmounts);
      setTailBetAmounts(newTailBetAmounts);
      setMultiZodiacSelection([]);
      setMultiZodiacAmount('');
      setSelectedNumbers(new Set());
      setAmount('');
      setInputText('');
      setOddEvenFilter(null);
      setColorFilter(null);
      setSizeFilter(null);
      setDomesticWildFilter(null);
      setMaleFemaleFilter(null);
      setHeavenEarthFilter(null);
      setLuckyUnluckyFilter(null);
      setSumOddEvenFilter(null);
    } else {
      alert('请先选择数字、生肖或尾数并输入金额');
    }
  };

  const deletePendingBet = (id: string) => {
    const index = pendingBets.findIndex(item => item.id === id);
    if (index === -1) return;

    const itemToDelete = pendingBets[index];
    setPendingBets(prev => prev.filter(item => item.id !== id));
    setDeletedBetsHistory(prev => [...prev, { item: itemToDelete, index }]);
  };

  const clearAllPendingBets = () => {
    if (pendingBets.length === 0) return;
    setPendingBets([]);
    setDeletedBetsHistory([]);
  };

  const undoDeletePendingBet = () => {
    if (deletedBetsHistory.length === 0) return;

    const lastDeleted = deletedBetsHistory[deletedBetsHistory.length - 1];
    const itemToRestore = lastDeleted.item;
    
    const newPendingBets = [...pendingBets];
    newPendingBets.splice(lastDeleted.index, 0, itemToRestore);
    setPendingBets(newPendingBets);
    setDeletedBetsHistory(prev => prev.slice(0, -1));
  };

  // Final confirm bets to table
  const handleConfirmBets = () => {
    if (pendingBets.length === 0) {
      alert('待确认区域没有内容可以提交');
      return;
    }

    // Add lottery type prefix to each line to ensure correct highlighting in the table
    // Note: item.text already contains the prefix from handleAddToPending
    const finalContent = pendingBets.map(item => item.text).join('\n');
    const uniqueLotteryTypes = Array.from(new Set(pendingBets.map(item => item.lotteryType)));
    const lotteryTypeDisplay = uniqueLotteryTypes.join(' ');

    const newBet: ConfirmedBet = {
      id: Math.random().toString(36).substr(2, 9),
      content: finalContent,
      total: currentPendingTotal,
      timestamp: Date.now(),
      lotteryType: lotteryTypeDisplay,
      basketId: selectedBasketId,
      items: [...pendingBets]
    };

    setConfirmedBets(prev => [...prev, newBet]);
    setPendingBets([]);
    setDeletedBetsHistory([]);

    // 增量同步：立即将新注单同步到服务器
    if (user && hasSyncedRef.current) {
      fetch('/api/sync/bet/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bet: newBet })
      })
        .then(res => {
          if (!res.ok) console.error('Failed to sync new bet to server');
        })
        .catch(err => console.error('Sync new bet error:', err));
    }
  };

  const handleExportExcel = async (betsToExport: ConfirmedBet[], filename: string) => {
    if (betsToExport.length === 0) {
      alert('没有注单可以导出');
      return;
    }

    if (user && user.role !== 'admin') {
      try {
        await deductPoints('download');
      } catch (err: any) {
        alert(err.message || '扣减积分失败，导出已拦截。');
        return;
      }
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Confirmed Bets');

    // Define columns
    worksheet.columns = [
      { header: '序号', key: 'index', width: 10, alignment: { horizontal: 'center' } },
      { header: '彩种', key: 'type', width: 15, alignment: { horizontal: 'center' } },
      { header: '注单内容', key: 'content', width: 60 },
      { header: '下注金额', key: 'total', width: 15, alignment: { horizontal: 'center' } },
      { header: '中奖类型', key: 'winType', width: 20, alignment: { horizontal: 'center' } },
      { header: '中奖金额', key: 'win', width: 15, alignment: { horizontal: 'center' } }
    ];

    // Style header
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };

    // Add data - sort by timestamp ascending (oldest first) to match UI serial numbers 1, 2, 3...
    const sortedBets = [...betsToExport].sort((a, b) => a.timestamp - b.timestamp);
    sortedBets.forEach((order, index) => {
      const totalWin = order.isFrozen && order.frozenWinAmount !== undefined
        ? order.frozenWinAmount
        : order.manualWinAmount !== undefined
          ? order.manualWinAmount
          : (order.items || []).reduce((sum, item) => {
              const win = calculateWinAmount(item.numberDeltas, item.flatNumberDeltas || {}, item.zodiacDeltas, item.teXiaoDeltas || {}, item.tailDeltas, item.multiZodiacDeltas, item.sixZodiacDeltas, item.fiveZodiacDeltas, item.fourZodiacDeltas, item.multiTailDeltas, item.notInDeltas, item.combinationWinDeltas || [], item.specialAttributeDeltas || {}, drawNumbers[item.lotteryType], item.lotteryType, specialMultipliers, item.position);
              return sum + (win || 0);
            }, 0);

      const winTypeStr = order.isFrozen && order.frozenWinType !== undefined
        ? order.frozenWinType
        : order.manualWinType !== undefined
          ? order.manualWinType
          : (() => {
              const winDetailsMap = (order.items || []).reduce((acc, item) => {
                const details = getWinningDetails(item.numberDeltas, item.flatNumberDeltas || {}, item.zodiacDeltas, item.teXiaoDeltas || {}, item.tailDeltas, item.multiZodiacDeltas, item.sixZodiacDeltas, item.fiveZodiacDeltas, item.fourZodiacDeltas, item.multiTailDeltas, item.notInDeltas, item.combinationWinDeltas || [], item.specialAttributeDeltas || {}, drawNumbers[item.lotteryType], item.position);
                Object.entries(details).forEach(([type, amt]) => {
                  acc[type] = (acc[type] || 0) + amt;
                });
                return acc;
              }, {} as Record<string, number>);
              return Object.entries(winDetailsMap).map(([type, sum]) => `${type}${sum}`).join(' ');
            })();

      const row = worksheet.addRow({
        index: index + 1,
        type: order.lotteryType,
        content: '', // Will be set as rich text
        total: order.total,
        winType: winTypeStr,
        win: totalWin > 0 ? totalWin : ''
      });

      // Style win cell if there's a win
      if (totalWin > 0) {
        const winCell = row.getCell('win');
        winCell.font = { bold: true, color: { argb: 'FFFF0000' } };
      }

      // Center align all columns except content
      row.getCell('index').alignment = { horizontal: 'center', vertical: 'middle' };
      row.getCell('type').alignment = { horizontal: 'center', vertical: 'middle' };
      row.getCell('total').alignment = { horizontal: 'center', vertical: 'middle' };
      row.getCell('winType').alignment = { horizontal: 'center', vertical: 'middle' };
      row.getCell('win').alignment = { horizontal: 'center', vertical: 'middle' };

      // Style other cells to match UI
      row.getCell('type').font = { bold: true, color: { argb: 'FF78716C' } }; // stone-500
      row.getCell('total').font = { bold: true, color: { argb: 'FF1C1917' } }; // stone-900
      row.getCell('index').font = { color: { argb: 'FFA8A29E' } }; // stone-400

      // Handle rich text for content (highlighting)
      const contentCell = row.getCell('content');
      const lines = order.content.split('\n');
      const richText: any[] = [];
      let lastDetectedLotteryType = '';

      lines.forEach((line, lineIdx) => {
        let currentLotteryType = lastDetectedLotteryType;
        const typeMatch = line.match(/【(.+?)】/);
        if (typeMatch) {
          currentLotteryType = typeMatch[1];
          lastDetectedLotteryType = currentLotteryType;
        } else if (order.lotteryType && !order.lotteryType.includes(' ')) {
          currentLotteryType = order.lotteryType;
        }

        const context = {
          drawNumbers: currentLotteryType ? drawNumbers[currentLotteryType] : [],
          isLocked: currentLotteryType ? isDrawLocked[currentLotteryType] : false
        };

        // Split line into segments by "各" or "下单"
        // We want to highlight only the parts BEFORE "各" or "下单"
        const segments = line.split(/(各|下单)/);
        
        segments.forEach((segment, segIdx) => {
          if (segment === '各' || segment === '下单') {
            richText.push({
              text: segment,
              font: { color: { argb: 'FF999999' } }
            });
            return;
          }

          // If this segment follows a "各" or "下单", it's an amount part
          const isAmountPart = segIdx > 0 && (segments[segIdx-1] === '各' || segments[segIdx-1] === '下单');
          
          if (isAmountPart) {
            // Only highlight the first number/unit as the amount, the rest might be next bet
            const amountMatch = segment.match(/^(\d+|[一二三四五六七八九十百千万]+(?:元|块)?)/);
            if (amountMatch) {
              const amountText = amountMatch[0];
              const remainingText = segment.slice(amountText.length);
              
              richText.push({
                text: amountText,
                font: { color: { argb: 'FF999999' } }
              });
              
              if (remainingText) {
                // Process remaining text as normal bet content
                processBetContent(remainingText, context, richText);
              }
            } else {
              richText.push({ text: segment, font: { color: { argb: 'FF999999' } } });
            }
          } else {
            processBetContent(segment, context, richText);
          }
        });

        if (lineIdx < lines.length - 1) {
          richText.push({ text: '\n' });
        }
      });

      function processBetContent(text: string, context: any, richText: any[]) {
        // 分割正则：在原有基础上增加 正[一二三四五六] 令牌，使位置指令能被单独分出来
        const parts = text.split(/(正[一二三四五六](?:特|特码)?|平?\d+尾|\d+头|\d{1,2}|[马蛇龙兔虎牛鼠猪狗鸡猴羊]|家肖|野肖|男肖|女肖|天肖|地肖|吉肖|凶肖|美肖|丑肖|红单|红双|蓝单|蓝双|绿单|绿双|金肖|木肖|水肖|火肖|土肖|红肖|蓝肖|绿肖|前肖|后肖|红波|蓝波|绿波|大数|小数|单数|双数|合单|合双|单|双|大|小|红|绿|蓝|家|野|男|女|天|地|吉|凶|美|丑|金|木|水|火|土)/);
        const drawNums = context.drawNumbers || [];
        const normalNums = drawNums.slice(0, 6);
        const specialNum = drawNums[6];
        const winningZodiacsNormal = normalNums.map((n: any) => getZodiacFromNumber(n as number)).filter(Boolean);
        const winningZodiacSpecial = getZodiacFromNumber(specialNum as number);
        const winningTails = drawNums.map((n: any) => (n === '' ? -1 : (n as number) % 10)).filter((t: number) => t !== -1);
        const specialTail = specialNum !== '' ? (specialNum as number) % 10 : -1;

        // 🔴 正码定位：遇到 正x token 后切换有效目标号码
        const posCharToIdxExcel: Record<string, number> = { '一': 0, '二': 1, '三': 2, '四': 3, '五': 4, '六': 5 };
        let effectiveSpecialNum: number | '' = specialNum;
        let effectiveIsPositionBet = false;
        let effectiveSpecialTail = specialTail;

        parts.forEach(part => {
          if (!part) return;

          // 正码定位前缀：切换目标号码并渲染为 amber
          if (/^正([一二三四五六])(?:特|特码)?$/.test(part)) {
            const posIdx = posCharToIdxExcel[part[1]];
            if (posIdx !== undefined && context.drawNumbers.length >= 7) {
              effectiveSpecialNum = context.drawNumbers[posIdx] as number;
              effectiveSpecialTail = typeof effectiveSpecialNum === 'number' ? effectiveSpecialNum % 10 : -1;
              effectiveIsPositionBet = true;
            }
            richText.push({ text: part, font: { color: { argb: 'FFF59E0B' }, bold: true } });
            return;
          }

          if (context.isLocked && context.drawNumbers.length >= 7) {
            if (/^\d{1,2}$/.test(part)) {
              const num = parseInt(part);
              if (num === effectiveSpecialNum) {
                richText.push({ text: part, font: { color: { argb: 'FFFF0000' }, bold: true, underline: true } });
              } else if (!effectiveIsPositionBet && normalNums.includes(num)) {
                richText.push({ text: part, font: { color: { argb: 'FF0000FF' }, bold: true, underline: true } });
              } else {
                richText.push({ text: part });
              }
            } else if (part.endsWith('尾')) {
              const tailMatch = part.match(/(\d+)尾/);
              if (tailMatch) {
                const tailDigits = tailMatch[1].split('');
                const isFlat = part.startsWith('平');

                if (isFlat) richText.push({ text: '平' });

                tailDigits.forEach(digit => {
                  const d = parseInt(digit);
                  // 平尾用蓝（正码）；普通尾用有效目标尾数判断红
                  const isWinning = isFlat ? (!effectiveIsPositionBet && winningTails.includes(d)) : d === effectiveSpecialTail;
                  richText.push({
                    text: digit,
                    font: isWinning ? { color: { argb: isFlat ? 'FF0000FF' : 'FFFF0000' }, bold: true, underline: true } : undefined
                  });
                });

                const isTailWinning = isFlat
                  ? (!effectiveIsPositionBet && winningTails.some(d => tailDigits.includes(d.toString())))
                  : tailDigits.includes(effectiveSpecialTail.toString());
                richText.push({
                  text: '尾',
                  font: isTailWinning ? { color: { argb: isFlat ? 'FF0000FF' : 'FFFF0000' }, bold: true, underline: true } : undefined
                });
              } else {
                richText.push({ text: part });
              }
            } else if (/^\d+头$/.test(part)) {
              // 头路下注高亮（Excel）：使用有效目标号码
              const headDigits = part.replace('头', '').split('');
              const headNums: number[] = [];
              headDigits.forEach((d: string) => {
                const digit = parseInt(d);
                if (digit === 0) {
                  for (let i = 1; i <= 9; i++) headNums.push(i);
                } else if (digit >= 1 && digit <= 4) {
                  for (let i = digit * 10; i < (digit + 1) * 10 && i <= 49; i++) headNums.push(i);
                }
              });
              const hasSpecial = effectiveSpecialNum !== '' && headNums.includes(effectiveSpecialNum as number);
              const hasNormal = !effectiveIsPositionBet && headNums.some((n: number) => normalNums.includes(n));
              if (hasSpecial) {
                richText.push({ text: part, font: { color: { argb: 'FFFF0000' }, bold: true, underline: true } });
              } else if (hasNormal) {
                richText.push({ text: part, font: { color: { argb: 'FF0000FF' }, bold: true, underline: true } });
              } else {
                richText.push({ text: part });
              }
            } else if (zodiacs.includes(part)) {
              const effZodiac = getZodiacFromNumber(effectiveSpecialNum as number);
              if (part === effZodiac) {
                richText.push({ text: part, font: { color: { argb: 'FFFF0000' }, bold: true, underline: true } });
              } else if (!effectiveIsPositionBet && winningZodiacsNormal.includes(part)) {
                richText.push({ text: part, font: { color: { argb: 'FF0000FF' }, bold: true, underline: true } });
              } else {
                richText.push({ text: part });
              }
            } else if (COMPOUND_ZODIAC_MAP[part]) {
              // 家肖/野肖/男肖/女肖/天肖/地肖/吉肖/凶肖/美肖/丑肖
              const effZodiac = getZodiacFromNumber(effectiveSpecialNum as number);
              const grpZodiacs = COMPOUND_ZODIAC_MAP[part];
              if (grpZodiacs.includes(effZodiac)) {
                richText.push({ text: part, font: { color: { argb: 'FFFF0000' }, bold: true, underline: true } });
              } else {
                richText.push({ text: part });
              }
            } else if (part.endsWith('肖') && part.length === 2 && ZODIAC_ATTR_LOOKUP[part[0]]) {
              // 金肖/木肖/水肖/火肖/土肖/红肖/蓝肖/绿肖/前肖/后肖
              const effZodiac = getZodiacFromNumber(effectiveSpecialNum as number);
              const attrZodiacs = ZODIAC_ATTR_LOOKUP[part[0]];
              if (attrZodiacs.includes(effZodiac)) {
                richText.push({ text: part, font: { color: { argb: 'FFFF0000' }, bold: true, underline: true } });
              } else if (!effectiveIsPositionBet && attrZodiacs.some((z: string) => winningZodiacsNormal.includes(z))) {
                richText.push({ text: part, font: { color: { argb: 'FF0000FF' }, bold: true, underline: true } });
              } else {
                richText.push({ text: part });
              }
            } else if (FIVE_ELEMENT_CHARS.has(part)) {
              // 金/木/水/火/土 — 五行，只看特码（有效位置）
              const nums = fiveElements[part] || [];
              if (effectiveSpecialNum !== '' && nums.includes(effectiveSpecialNum as number)) {
                richText.push({ text: part, font: { color: { argb: 'FFFF0000' }, bold: true, underline: true } });
              } else {
                richText.push({ text: part });
              }
            } else if (['单', '双', '大', '小', '红', '绿', '蓝', '家', '野', '男', '女', '天', '地', '吉', '凶', '美', '丑', '红单', '红双', '蓝单', '蓝双', '绿单', '绿双', '合单', '合双', '红波', '蓝波', '绿波', '大数', '小数', '单数', '双数'].includes(part)) {
              // 构建临时有效 context（将 drawNumbers[6] 替换为有效目标号码）
              const effDrawNums = [...(context.drawNumbers as (number | '')[])];
              if (effectiveIsPositionBet && effectiveSpecialNum !== '') effDrawNums[6] = effectiveSpecialNum;
              const effContext = { drawNumbers: effDrawNums, isLocked: context.isLocked };
              if (checkIsWinner(part, effContext)) {
                richText.push({ text: part, font: { color: { argb: 'FFFF0000' }, bold: true, underline: true } });
              } else {
                richText.push({ text: part });
              }
            } else {
              richText.push({ text: part });
            }
          } else {
            richText.push({ text: part });
          }
        });
      }

      contentCell.value = { richText };
      contentCell.alignment = { wrapText: true, vertical: 'top' };
    });

    // Add summary
    const totalSum = betsToExport.reduce((sum, order) => sum + order.total, 0);
    const breakdownAggregation: Record<string, { amount: number; multiplier: number; win: number }> = {};
    
    // Sort chronological for Excel
    const chronologicalBets = [...betsToExport].sort((a, b) => a.timestamp - b.timestamp);
    
    const totalWinSum = chronologicalBets.reduce((sum, order) => {
      // Use frozenWinAmount if available
      if (order.isFrozen && order.frozenWinAmount !== undefined) {
        if (order.frozenWinAmount > 0) {
          const type = order.frozenWinType || '历史已冻结';
          const key = `FROZEN_${type}`;
          if (!breakdownAggregation[key]) {
            breakdownAggregation[key] = { amount: 1, multiplier: 1, win: 0 };
          }
          breakdownAggregation[key].win += order.frozenWinAmount;
        }
        return sum + order.frozenWinAmount;
      }
      // Use manualWinAmount if available
      if (order.manualWinAmount !== undefined) {
        if (order.manualWinAmount > 0) {
          const type = order.manualWinType || '手动修改';
          const key = `MANUAL_${type}`;
          if (!breakdownAggregation[key]) {
            breakdownAggregation[key] = { amount: 1, multiplier: 1, win: 0 };
          }
          breakdownAggregation[key].win += order.manualWinAmount;
        }
        return sum + order.manualWinAmount;
      }
      const orderWin = (order.items || []).reduce((itemSum, item) => {
        const breakdown = getWinningBreakdown(
          item.numberDeltas,
          item.flatNumberDeltas || {},
          item.zodiacDeltas,
          item.teXiaoDeltas || {},
          item.tailDeltas,
          item.multiZodiacDeltas,
          item.sixZodiacDeltas,
          item.fiveZodiacDeltas,
          item.fourZodiacDeltas,
          item.multiTailDeltas,
          item.notInDeltas,
          item.combinationWinDeltas || [],
          item.specialAttributeDeltas || {},
          drawNumbers[item.lotteryType],
          item.lotteryType,
          specialMultipliers,
          item.position // 🔴 新增：传递正码定位位置
        );

        breakdown.forEach(b => {
          const key = `${b.type}_${b.multiplier}`;
          if (!breakdownAggregation[key]) {
            breakdownAggregation[key] = { amount: 0, multiplier: b.multiplier, win: 0 };
          }
          breakdownAggregation[key].amount += b.amount;
          breakdownAggregation[key].win += b.win;
        });

        const win = calculateWinAmount(
          item.numberDeltas,
          item.flatNumberDeltas || {},
          item.zodiacDeltas,
          item.teXiaoDeltas || {},
          item.tailDeltas,
          item.multiZodiacDeltas,
          item.sixZodiacDeltas,
          item.fiveZodiacDeltas,
          item.fourZodiacDeltas,
          item.multiTailDeltas,
          item.notInDeltas,
          item.combinationWinDeltas || [],
          item.specialAttributeDeltas || {},
          drawNumbers[item.lotteryType],
          item.lotteryType,
          specialMultipliers,
          item.position // 🔴 新增：传递正码定位位置
        );
        return itemSum + (win || 0);
      }, 0);
      return sum + orderWin;
    }, 0);

    const mergedBreakdown = Object.entries(breakdownAggregation)
      .reduce((acc: Record<string, { typeName: string; amount: number; multiplier: number; win: number; isFromFrozen: boolean }>, [key, data]) => {
        if (key.startsWith('MANUAL_') || key.startsWith('FROZEN_')) {
          // 提取类型名（例如从 FROZEN_特50 中提取 特50）
          const typeName = key.split('_').slice(1).join('_');
          if (!acc[typeName]) {
            acc[typeName] = { typeName, amount: 1, multiplier: 1, win: 0, isFromFrozen: true };
          }
          acc[typeName].win += data.win;
          return acc;
        }
        // 普通类型按 typeName 合并
        const typeName = key.split('_')[0];
        if (!acc[typeName]) {
          acc[typeName] = { typeName, amount: 0, multiplier: data.multiplier, win: 0, isFromFrozen: false };
        }
        acc[typeName].amount += data.amount;
        acc[typeName].win += data.win;
        return acc;
      }, {});

    const breakdownLines = Object.entries(mergedBreakdown)
      .map(([_, data]) => {
        if (data.isFromFrozen) {
          return `${data.typeName} = ${data.win}`;
        }
        return `${data.typeName} ${data.amount}*${data.multiplier}=${data.win}`;
      });

    worksheet.addRow([]);
    worksheet.addRow([]);

    // Total Bet Sum (总下注金额)
    worksheet.addRow(['总下注金额', totalSum]);
    const betSummaryRow = worksheet.lastRow;
    if (betSummaryRow) {
      betSummaryRow.getCell(1).font = { bold: true };
      betSummaryRow.getCell(1).alignment = { horizontal: 'center' };
      betSummaryRow.getCell(2).font = { bold: true };
      betSummaryRow.getCell(2).alignment = { horizontal: 'center' };
    }

    // Total Win Sum (中奖金额)
    worksheet.addRow(['中奖金额', totalWinSum]);
    const winSummaryRow = worksheet.lastRow;
    if (winSummaryRow) {
      winSummaryRow.getCell(1).font = { bold: true };
      winSummaryRow.getCell(1).alignment = { horizontal: 'center' };
      winSummaryRow.getCell(2).font = { bold: true };
      winSummaryRow.getCell(2).alignment = { horizontal: 'center' };
    }

    // Commission (水)
    const commissionAmt = totalSum * (commissionRate / 100);
    worksheet.addRow(['水', commissionAmt.toFixed(1)]);
    const commissionRow = worksheet.lastRow;
    if (commissionRow) {
      commissionRow.getCell(1).font = { bold: true };
      commissionRow.getCell(1).alignment = { horizontal: 'center' };
      commissionRow.getCell(2).font = { bold: true };
      commissionRow.getCell(2).alignment = { horizontal: 'center' };
    }

    // 庄进/庄出 (calculated by formula: 总下注金额 - 中奖金额 - 水)
    const remainingSum = totalSum - totalWinSum - commissionAmt;
    // Excel cell references (column B): betSummaryRow=B?, winSummaryRow=B?, commissionRow=B?
    const betCellRef = betSummaryRow?.getCell(2).address;
    const winCellRef = winSummaryRow?.getCell(2).address;
    const commissionCellRef = commissionRow?.getCell(2).address;
    const zhuangFormula = betCellRef && winCellRef && commissionCellRef
      ? `${betCellRef}-${winCellRef}-${commissionCellRef}`
      : '';

    const zhuangLabel = remainingSum >= 0 ? '庄进' : '庄出';
    worksheet.addRow([zhuangLabel, zhuangFormula ? { formula: zhuangFormula } : remainingSum.toFixed(1)]);
    const remainingRow = worksheet.lastRow;
    if (remainingRow) {
      remainingRow.getCell(1).font = { bold: true };
      remainingRow.getCell(1).alignment = { horizontal: 'center' };
      remainingRow.getCell(2).font = { bold: true, color: remainingSum >= 0 ? { argb: 'FF059669' } : { argb: 'FFDC2626' } };
      remainingRow.getCell(2).alignment = { horizontal: 'center' };
    }

    // Add winning breakdowns in the 5th column
    breakdownLines.forEach((line, idx) => {
      let targetRow: any;
      if (idx === 0) {
        targetRow = betSummaryRow;
      } else if (idx === 1) {
        targetRow = winSummaryRow;
      } else if (idx === 2) {
        targetRow = commissionRow;
      } else if (idx === 3) {
        targetRow = remainingRow;
      } else {
        targetRow = worksheet.addRow(['', '', '', '', '']);
      }
      
      if (targetRow) {
        const detailsCell = targetRow.getCell(5);
        detailsCell.value = line;
        detailsCell.font = { size: 9, color: { argb: 'FF78716C' } };
      }
    });

    // Generate and download
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    window.URL.revokeObjectURL(url);
  };

  const handleAddManualBet = () => {
    if (!manualContent.trim() || manualTotal === '') {
      alert('请填写注单内容和金额');
      return;
    }

    // Attempt to parse manual content for deltas
    const { parsedBets, parsedFlatBets, parsedZodiacBets, parsedTeXiaoBets, parsedTailBets, parsedSpecialAttributeBets, parsedMultiZodiacBets, parsedMultiTailBets, parsedNotInBets, parsedCombinationWinBets } = parseBetInput(manualContent);

    const newBet: ConfirmedBet = {
      id: Math.random().toString(36).substr(2, 9),
      content: manualContent,
      total: Number(manualTotal),
      timestamp: Date.now(),
      lotteryType: selectedLotteryType,
      basketId: selectedBasketId,
      items: [{
        id: Math.random().toString(36).substr(2, 9),
        text: manualContent,
        numberDeltas: parsedBets,
        flatNumberDeltas: parsedFlatBets,
        zodiacDeltas: parsedZodiacBets,
        teXiaoDeltas: parsedTeXiaoBets,
        tailDeltas: parsedTailBets,
        specialAttributeDeltas: parsedSpecialAttributeBets,
        multiZodiacDeltas: parsedMultiZodiacBets,
        sixZodiacDeltas: [],
        fiveZodiacDeltas: [],
        fourZodiacDeltas: [],
        multiTailDeltas: parsedMultiTailBets,
        notInDeltas: parsedNotInBets,
        combinationWinDeltas: parsedCombinationWinBets,
        total: Number(manualTotal),
        lotteryType: selectedLotteryType,
        timestamp: Date.now()
      }]
    };

    setConfirmedBets(prev => [...prev, newBet]);
    setManualContent('');
    setManualTotal('');
    setIsAddingManual(false);

    // 增量同步：立即将手动添加的注单同步到服务器
    if (user && hasSyncedRef.current) {
      fetch('/api/sync/bet/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bet: newBet })
      })
        .then(res => {
          if (!res.ok) console.error('Failed to sync manual bet to server');
        })
        .catch(err => console.error('Sync manual bet error:', err));
    }
  };

  const deleteConfirmedBet = (index: number) => {
    const betToDelete = confirmedBets[index];
    const newBets = [...confirmedBets];
    newBets.splice(index, 1);
    setConfirmedBets(newBets);

    // 增量同步：立即将删除操作同步到服务器
    if (user && hasSyncedRef.current && betToDelete) {
      fetch('/api/sync/bet/delete', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: betToDelete.id })
      })
        .then(res => {
          if (!res.ok) console.error('Failed to sync bet deletion to server');
        })
        .catch(err => console.error('Sync delete bet error:', err));
    }
  };

  const deleteOrdersByDate = (date: string) => {
    const basketName = getBasketDisplayName(selectedBasketId);
    if (window.confirm(`确定要删除 ${basketName} 中 ${date} 的所有订单吗？`)) {
      const betsToDelete = confirmedBets.filter(bet =>
        getBeijingDateString(bet.timestamp) === date && bet.basketId === selectedBasketId
      );
      const newBets = confirmedBets.filter(bet =>
        !(getBeijingDateString(bet.timestamp) === date && bet.basketId === selectedBasketId)
      );
      setConfirmedBets(newBets);

      // 增量同步：批量删除指定日期的注单
      if (user && hasSyncedRef.current && betsToDelete.length > 0) {
        const idsToDelete = betsToDelete.map(b => b.id);
        fetch('/api/sync/bet/delete', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: idsToDelete })
        })
          .then(res => {
            if (!res.ok) console.error('Failed to sync batch deletion to server');
          })
          .catch(err => console.error('Sync batch delete error:', err));
      }
    }
  };

  // 🔴 性能优化：renderBetContent 提升为独立 useCallback — 不再随 renderHighlightedText 每次调用重建
  // 使用模块级 BET_CONTENT_SPLIT_REGEX / restorePlaceholders / HEAD_RANGE_CACHE / zodiacSet / winningContextCache
  const renderBetContent = useCallback((text: string, lotteryType: string) => {
    // 占位符还原（early-exit：无占位符时零开销）
    const displayText = restorePlaceholders(text);

    // 模块级正则分割 token（只编译一次）
    const parts = displayText.split(BET_CONTENT_SPLIT_REGEX);

    // 从预计算缓存读取该彩种的中奖派生值
    const entry = winningContextCache[lotteryType] || {
      drawNums: [] as (number | '')[],
      isLocked: false,
      normalNums: [] as (number | '')[],
      specialNum: '' as number | '',
      winningZodiacsNormal: [] as string[],
      winningZodiacSpecial: '',
      winningTails: [] as number[],
      specialTail: -1,
      normalNumsList: [] as number[],
    };
    const {
      drawNums, isLocked, normalNums, specialNum,
      winningZodiacsNormal, winningZodiacSpecial,
      winningTails, specialTail, normalNumsList
    } = entry;

    // checkIsWinner 所需的 context（仅构造一次）
    const context = { drawNumbers: drawNums, isLocked };

    let isTeXiaoContext = false;
    let isCombinationContext = false;

    // 🔴 正码定位高亮：遇到 正x token 后切换到对应位置号码
    let effectiveSpecialNum: number | '' = specialNum;
    let effectiveSpecialZodiac: string = winningZodiacSpecial;
    let effectiveIsPositionBet = false; // true 时关闭蓝色（平码）高亮

    const posCharToIdx: Record<string, number> = { '一': 0, '二': 1, '三': 2, '四': 3, '五': 4, '六': 5 };

    return parts.map((part, partIdx) => {
      if (!part) return null;

      if (part === '不要') {
        return <span key={partIdx} className="text-stone-400 font-medium mx-0.5">{part}</span>;
      }

      if (part === '其他各' || part === '其他') {
        return <span key={partIdx} className="text-stone-400 font-medium mx-0.5">{part}</span>;
      }

      if (COMBO_TYPE_TOKENS.has(part)) {
        isCombinationContext = true;
        return <span key={partIdx} className="text-emerald-600 font-bold">{part}</span>;
      }

      if (part === '特肖') {
        isTeXiaoContext = true;
        return <span key={partIdx} className="text-red-600 font-bold">{part}</span>;
      }

      if (part === '拖') {
        return <span key={partIdx} className="text-stone-400 font-medium mx-0.5">{part}</span>;
      }

      if (/^正[一二三四五六](?:特|特码)?$/.test(part)) {
        // 切换有效目标位置号码
        const posIdx = posCharToIdx[part[1]];
        if (posIdx !== undefined && isLocked && drawNums.length >= 7) {
          effectiveSpecialNum = drawNums[posIdx] as number;
          effectiveSpecialZodiac = getZodiacFromNumber(effectiveSpecialNum as number);
          effectiveIsPositionBet = true;
        }
        return <span key={partIdx} className="text-amber-600 font-bold">{part}</span>;
      }

      if (isLocked && drawNums.length >= 7) {
        if (/^\d{1,2}$/.test(part)) {
          const num = parseInt(part);
          if (num === effectiveSpecialNum) {
            return <span key={partIdx} className="text-red-600 font-black underline decoration-2 underline-offset-4 bg-red-50 px-0.5 rounded">{part}</span>;
          } else if (!effectiveIsPositionBet && normalNumsList.includes(num)) {
            return <span key={partIdx} className="text-blue-600 font-black underline decoration-2 underline-offset-4 bg-blue-50 px-0.5 rounded">{part}</span>;
          }
        } else if (part.endsWith('尾')) {
          const tailMatch = part.match(/^((?:平特|平)?)(\d+(?:[.,，]\d+)*[.,，]?)((?:[二三四五2345两]?连尾|[二三四五两]尾|尾))$/);
          if (tailMatch) {
            const flatPrefix = tailMatch[1];   // 「平」「平特」或空串
            const tailDigits = tailMatch[2].replace(/[.,，]/g, '').split('');
            const tailLabel = tailMatch[3];    // 「四连尾」「尾」等
            // 平尾（有平/平特前缀）或连尾（含「连」）需要双色高亮（涉及正码）；普通尾/尾各号只看特码
            const isDualColor = flatPrefix.length > 0 || tailLabel.includes('连');
            // 正码定位时，使用目标位置的尾数
            const effTail = effectiveSpecialNum !== '' ? (effectiveSpecialNum as number) % 10 : specialTail;

            return (
              <span key={partIdx} className="inline-flex items-center">
                {flatPrefix && <span>{flatPrefix}</span>}
                {tailDigits.map((digit, dIdx) => {
                  const d = parseInt(digit);
                  const isSpecialWin = d === effTail;
                  const isNormalWin = isDualColor && !effectiveIsPositionBet && winningTails.includes(d) && d !== effTail;

                  let colorClass = "";
                  if (isSpecialWin) {
                    colorClass = "text-red-600 font-black underline decoration-2 underline-offset-4 bg-red-50 px-0.5 rounded";
                  } else if (isNormalWin) {
                    colorClass = "text-blue-600 font-black underline decoration-2 underline-offset-4 bg-blue-50 px-0.5 rounded";
                  }

                  return (
                    <span key={dIdx} className={colorClass}>
                      {digit}
                    </span>
                  );
                })}
                {/* 中间修饰词（如「四连」），普通文本 */}
                {tailLabel.length > 1 && <span className="text-stone-500">{tailLabel.slice(0, -1)}</span>}
                {/* 「尾」字跟随高亮 */}
                <span className={tailDigits.some(d => parseInt(d) === effTail) ? "text-red-600 font-black underline decoration-2 underline-offset-4 bg-red-50 px-0.5 rounded" : isDualColor && !effectiveIsPositionBet && tailDigits.some(d => winningTails.includes(parseInt(d))) ? "text-blue-600 font-black underline decoration-2 underline-offset-4 bg-blue-50 px-0.5 rounded" : ""}>
                  尾
                </span>
              </span>
            );
          }
        } else if (part === '平码' || part === '独平') {
          return <span key={partIdx} className="text-blue-600 font-bold">{part}</span>;
        } else if (zodiacSet.has(part)) {
          if (part === effectiveSpecialZodiac) {
            return <span key={partIdx} className="text-red-600 font-black underline decoration-2 underline-offset-4 bg-red-50 px-0.5 rounded">{part}</span>;
          } else if (!isTeXiaoContext && !effectiveIsPositionBet && winningZodiacsNormal.includes(part)) {
            return <span key={partIdx} className="text-blue-600 font-black underline decoration-2 underline-offset-4 bg-blue-50 px-0.5 rounded">{part}</span>;
          }
        } else if (SPECIAL_ATTR_TOKENS.has(part)) {
          const effectiveDrawNums = [...drawNums];
          if (effectiveIsPositionBet && effectiveSpecialNum !== '') effectiveDrawNums[6] = effectiveSpecialNum;
          const effectiveContext = { drawNumbers: effectiveDrawNums, isLocked };
          if (checkIsWinner(part, effectiveContext)) {
            return <span key={partIdx} className="text-red-600 font-black underline decoration-2 underline-offset-4 bg-red-50 px-0.5 rounded">{part}</span>;
          }
        } else if (FIVE_ELEMENT_CHARS.has(part)) {
          const numbersInElement = fiveElements[part];
          const hasSpecial = effectiveSpecialNum !== '' && numbersInElement.includes(effectiveSpecialNum as number);

          if (hasSpecial) {
            return <span key={partIdx} className="text-red-600 font-black underline decoration-2 underline-offset-4 bg-red-50 px-0.5 rounded">{part}</span>;
          }
        } else if (COMPOUND_ZODIAC_MAP[part]) {
          // 家肖/男肖/女肖/天肖/地肖/吉肖/凶肖等复合生肖词，仅红色（特码下注）
          const zodiacs = COMPOUND_ZODIAC_MAP[part];
          const hasSpecial = zodiacs.includes(effectiveSpecialZodiac);
          if (hasSpecial) {
            return <span key={partIdx} className="text-red-600 font-black underline decoration-2 underline-offset-4 bg-red-50 px-0.5 rounded">{part}</span>;
          }
        } else if (part.endsWith('肖') && part.length === 2) {
          // 处理生肖属性：金肖、木肖、水肖、火肖、土肖、红肖、蓝肖、绿肖、前肖、后肖
          const attrZodiacs = ZODIAC_ATTR_LOOKUP[part[0]];

          if (attrZodiacs && attrZodiacs.length > 0) {
            const hasSpecial = attrZodiacs.includes(effectiveSpecialZodiac);
            const hasNormal = !effectiveIsPositionBet && attrZodiacs.some(z => winningZodiacsNormal.includes(z));

            if (hasSpecial) {
              return <span key={partIdx} className="text-red-600 font-black underline decoration-2 underline-offset-4 bg-red-50 px-0.5 rounded">{part}</span>;
            } else if (hasNormal) {
              return <span key={partIdx} className="text-blue-600 font-black underline decoration-2 underline-offset-4 bg-blue-50 px-0.5 rounded">{part}</span>;
            }
          }
        } else if (/^\d+头$/.test(part)) {
          // 头路下注高亮：逐位渲染数字，只看有效目标号码（红色）
          const headDigitChars = part.slice(0, -1).split('');
          const anySpecial = headDigitChars.some(d => {
            const range = HEAD_RANGE_CACHE[parseInt(d)];
            return range != null && effectiveSpecialNum !== '' && range.includes(effectiveSpecialNum as number);
          });
          return (
            <span key={partIdx} className="inline-flex items-center">
              {headDigitChars.map((d, i) => {
                const range = HEAD_RANGE_CACHE[parseInt(d)];
                const isSpecial = range != null && effectiveSpecialNum !== '' && range.includes(effectiveSpecialNum as number);
                return <span key={i} className={isSpecial ? "text-red-600 font-black underline decoration-2 underline-offset-4 bg-red-50 px-0.5 rounded" : ""}>{d}</span>;
              })}
              <span className={anySpecial ? "text-red-600 font-black underline decoration-2 underline-offset-4 bg-red-50 px-0.5 rounded" : ""}>头</span>
            </span>
          );
        }
      }
      return <span key={partIdx}>{part}</span>;
    });
  }, [winningContextCache]);

  const renderHighlightedText = useCallback((text: string, fallbackLotteryType?: string) => {
    const lines = text.split('\n');
    let lastDetectedLotteryType = '';

    // If fallback is a single lottery type, use it as initial sticky type
    if (fallbackLotteryType && !fallbackLotteryType.includes(' ')) {
      lastDetectedLotteryType = fallbackLotteryType;
    }

    return lines.map((line, lineIdx) => {
      // Detect lottery type from prefix like 【新澳】
      let currentLotteryType = lastDetectedLotteryType;
      const typeMatch = line.match(/【(.+?)】/);
      if (typeMatch) {
        currentLotteryType = typeMatch[1];
        lastDetectedLotteryType = currentLotteryType;
      }

      // Split line into segments by "各" or "下单"
      const segments = line.split(/(各|下单)/);

      return (
        <div key={lineIdx} className="flex flex-wrap items-center gap-x-0.5">
          {segments.map((segment, segIdx) => {
            if (segment === '各' || segment === '下单') {
              return <span key={segIdx} className="text-stone-400 font-medium">{segment}</span>;
            }

            const isAmountPart = segIdx > 0 && (segments[segIdx-1] === '各' || segments[segIdx-1] === '下单');

            if (isAmountPart) {
              const amountMatch = segment.match(/^(\d+|[一二三四五六七八九十百千万]+(?:元|块)?)/);
              if (amountMatch) {
                const amountText = amountMatch[0];
                const remainingText = segment.slice(amountText.length);

                return (
                  <React.Fragment key={segIdx}>
                    <span className="text-stone-400 font-bold">{amountText}</span>
                    {remainingText && renderBetContent(remainingText, currentLotteryType)}
                  </React.Fragment>
                );
              } else {
                return <span key={segIdx} className="text-stone-400 font-medium">{segment}</span>;
              }
            } else {
              return <React.Fragment key={segIdx}>{renderBetContent(segment, currentLotteryType)}</React.Fragment>;
            }
          })}
        </div>
      );
    });
  }, [renderBetContent]);

  const renderHighlightedInput = useCallback((text: string, validPhrases: string[] = [], invalidPhrases: string[] = []) => {
    if (!text) return null;

    // 按长度降序排序，防止子串提取干扰（比如 '123' 中的 '12' 抢先匹配）
    const sortedPhrases = [...invalidPhrases, ...validPhrases]
      .filter(Boolean)
      .sort((a, b) => b.length - a.length);

    if (sortedPhrases.length === 0) return text;

    const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const escaped = sortedPhrases.map(escapeRegExp);
    const regex = new RegExp(`(${escaped.join('|')})`, 'g');
    const parts = text.split(regex);

    return parts.map((part, idx) => {
      if (invalidPhrases.includes(part)) {
        return <span key={idx} className="bg-rose-500/20 border-b-2 border-rose-500/40">{part}</span>;
      }
      if (validPhrases.includes(part)) {
        // 如果有效词组中包含无效号码，需要将无效号码单独标红
        const containedInvalids = invalidPhrases.filter(ip => part.includes(ip));
        if (containedInvalids.length > 0) {
          containedInvalids.sort((a, b) => b.length - a.length);
          const invalidRegex = new RegExp(`(${containedInvalids.map(escapeRegExp).join('|')})`, 'g');
          const subParts = part.split(invalidRegex);
          return (
            <React.Fragment key={idx}>
              {subParts.map((subPart, subIdx) => {
                if (containedInvalids.includes(subPart)) {
                  return <span key={subIdx} className="bg-rose-500/20 border-b-2 border-rose-500/40">{subPart}</span>;
                }
                return <span key={subIdx} className="bg-emerald-400/20 border-b-2 border-emerald-400/30">{subPart}</span>;
              })}
            </React.Fragment>
          );
        }
        return <span key={idx} className="bg-emerald-400/20 border-b-2 border-emerald-400/30">{part}</span>;
      }
      return part;
    });
  }, []);

  const handleInputScroll = () => {
    if (textareaRef.current && inputScrollRef.current) {
      inputScrollRef.current.scrollTop = textareaRef.current.scrollTop;
      inputScrollRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleAddToPending();
    }
  };

  const highlightedInput = useMemo(() => renderHighlightedInput(inputText, parsedResult.validPhrases || [], parsedResult.invalidPhrases || []), [inputText, parsedResult.validPhrases, parsedResult.invalidPhrases]);

  const textInputStyle = {
    fontFamily: 'Consolas, Monaco, "Courier New", monospace',
    fontSize: '14px',
    lineHeight: '24px',
    letterSpacing: 'normal',
    wordSpacing: 'normal',
    padding: '12px',
    borderWidth: '1px',
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center font-bold text-stone-600 text-xs tracking-widest uppercase">
        正在载入安全会话...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
        <LoginRegister />
      </div>
    );
  }

  return (
    <div className="h-screen bg-stone-50 text-stone-950 font-sans flex flex-col overflow-hidden">
      {/* 1. Header Navigation (Top Section) */}
      <header className="bg-white border-b border-stone-200 flex items-center justify-between px-6 py-2 shrink-0">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-stone-950 tracking-tight">系统管理</h2>
            <div className="h-4 w-px bg-stone-200"></div>
            <nav className="flex items-center gap-1">
              <button 
                onClick={() => setCurrentPage('order')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${currentPage === 'order' ? 'bg-stone-800 text-white shadow-md' : 'text-stone-500 hover:bg-stone-50'}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
                下单页
              </button>
              <button 
                onClick={() => setCurrentPage('draw')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${currentPage === 'draw' ? 'bg-stone-800 text-white shadow-md' : 'text-stone-500 hover:bg-stone-50'}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="m16 10-4 4-4-4"/></svg>
                开奖页
              </button>
              <button
                onClick={() => setCurrentPage('wechat')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${currentPage === 'wechat' ? 'bg-stone-800 text-white shadow-md' : 'text-stone-500 hover:bg-stone-50'}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                微信导入
              </button>
              <button 
                onClick={() => setCurrentPage('confirm')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${currentPage === 'confirm' ? 'bg-stone-800 text-white shadow-md' : 'text-stone-500 hover:bg-stone-50'}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                注单页
                {todayBets.length > 0 && (
                  <span className="ml-1 bg-red-500 text-white text-[9px] px-1.5 py-0.5 rounded-full font-black">{todayBets.length}</span>
                )}
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">彩种选择:</span>
            <div className="flex items-center gap-2">
              <div className="flex gap-1 bg-stone-100 p-1 rounded-xl border border-stone-200 shadow-inner">
                {lotteryTypes.map(type => (
                  <div key={type} className="flex flex-col items-center">
                    <button
                      onClick={() => !isLotteryTypeLocked && setSelectedLotteryType(type)}
                      className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all ${selectedLotteryType === type ? 'bg-stone-950 text-white shadow-md' : 'text-stone-400 hover:text-stone-600'}`}
                    >
                      {type}
                    </button>
                    {editingMultiplierType === type ? (
                      <input
                        autoFocus
                        type="text"
                        value={editingMultiplierValue}
                        onBlur={() => {
                          const val = parseFloat(editingMultiplierValue);
                          if (!isNaN(val)) {
                            const roundedVal = Math.round(val * 10) / 10;
                            handleUpdateSpecialMultipliers(prev => ({ ...prev, [type]: roundedVal }));
                          }
                          setEditingMultiplierType(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const val = parseFloat(editingMultiplierValue);
                            if (!isNaN(val)) {
                              const roundedVal = Math.round(val * 10) / 10;
                              handleUpdateSpecialMultipliers(prev => ({ ...prev, [type]: roundedVal }));
                            }
                            setEditingMultiplierType(null);
                          } else if (e.key === 'Escape') {
                            setEditingMultiplierType(null);
                          }
                        }}
                        onChange={(e) => {
                          setEditingMultiplierValue(e.target.value);
                        }}
                        className="w-10 h-3.5 bg-white border border-stone-200 rounded text-[8px] font-black text-center outline-none focus:border-stone-400 mt-0.5"
                      />
                    ) : (
                      <div
                        onClick={(e) => {
                          // detail === 1 is single click, detail === 2 is double click but handled by onDoubleClick
                          if (e.detail === 1) {
                            handleUpdateSpecialMultipliers(prev => ({
                              ...prev,
                              [type]: prev[type] === 47 ? 46 : 47
                            }));
                          }
                        }}
                        onDoubleClick={() => {
                          setEditingMultiplierType(type);
                          setEditingMultiplierValue((specialMultipliers[type] || (['新澳', '老澳', '香港', '老cc'].includes(type) ? 47 : 46)).toString());
                        }}
                        className={`text-[8px] font-black tracking-tighter px-1 rounded transition-colors mt-0.5 cursor-pointer select-none ${
                          // 🔴 修复：使用 displayVal 判断颜色，避免 undefined 导致样式错误
                          (specialMultipliers[type] ?? (['新澳', '老澳', '香港', '老cc'].includes(type) ? 47 : 46)) === 47 ? 'text-amber-600' : 'text-stone-400'
                        } hover:bg-stone-200`}
                        title="单击切换46/47，双击编辑"
                      >
                        {/* 🔴 修复：specialMultipliers[type] 为 undefined 时使用默认值，不渲染空白 */}
                        {specialMultipliers[type] ?? (['新澳', '老澳', '香港', '老cc'].includes(type) ? 47 : 46)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <button
                onClick={() => setIsLotteryTypeLocked(!isLotteryTypeLocked)}
                className={`p-1.5 rounded-lg transition-all ${isLotteryTypeLocked ? 'bg-red-500 text-white shadow-md' : 'bg-stone-100 text-stone-400 hover:text-stone-600 border border-stone-200'}`}
                title={isLotteryTypeLocked ? "解锁彩种自动识别" : "锁定当前彩种"}
              >
                {isLotteryTypeLocked ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>
                )}
              </button>
              <button
                onClick={() => {
                  if (window.confirm('是否确定要将所有彩种的特码倍率恢复为默认设置？')) {
                    const defaults = lotteryTypes.reduce((acc, type) => {
                      const isHigh = ['新澳', '老澳', '香港', '老cc'].includes(type);
                      return { ...acc, [type]: isHigh ? 47 : 46 };
                    }, {});
                    handleResetSpecialMultipliers(defaults);
                  }
                }}
                className="p-1.5 rounded-lg bg-stone-100 text-stone-400 hover:text-stone-600 border border-stone-200 transition-all"
                title="刷新并重置所有彩种倍率为默认"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
                  <path d="M21 3v5h-5"/>
                  <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/>
                  <path d="M8 16H3v5"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setCurrentPage('batch')}
            className={`p-1.5 rounded-lg transition-all border ${currentPage === 'batch' ? 'bg-stone-800 text-white border-stone-800 shadow-md' : 'bg-stone-100 text-stone-400 hover:text-stone-600 border-stone-200'}`}
            title="批量导入"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          </button>
          {user && (
            <>
              <button
                onClick={() => setIsReplacementPanelOpen(true)}
                className="px-3 py-2 bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-700 hover:text-purple-900 rounded-xl text-[10px] font-bold transition-all flex items-center gap-2 shadow-sm"
                title="文字替换设置"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/>
                  <path d="M21 3v5h-5"/>
                </svg>
                替换词
              </button>
              <div className="flex items-center gap-3 bg-stone-50 border border-stone-200/60 px-3 py-1.5 rounded-xl shadow-sm">
              <div className="flex flex-col items-end text-[10px] font-bold text-stone-600 leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-stone-800">{user.username}</span>
                  {user.role === 'admin' && (
                    <span className="bg-amber-100 text-amber-700 text-[8px] px-1 rounded-sm">管理员</span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5 font-mono text-[9px]">
                  <span className="text-amber-600">积分: {user.points}</span>
                  <span className="w-1 h-1 bg-stone-300 rounded-full"></span>
                  {user.monthly_card_expires_at && new Date(user.monthly_card_expires_at).getTime() > Date.now() ? (
                    <span className="text-emerald-600" title={user.monthly_card_expires_at}>月卡有效</span>
                  ) : (
                    <span className="text-stone-400">无月卡</span>
                  )}
                </div>
              </div>

              {user.role === 'admin' && (
                <button
                  onClick={() => setCurrentPage(currentPage === 'admin' ? 'order' : 'admin')}
                  className={`px-2 py-1 rounded-lg text-[9px] font-black tracking-tight border transition-all ${
                    currentPage === 'admin'
                      ? 'bg-amber-600 border-amber-700 text-white shadow-sm'
                      : 'bg-white border-stone-200 text-amber-700 hover:bg-stone-100'
                  }`}
                >
                  {currentPage === 'admin' ? '返回系统' : '后台管理'}
                </button>
              )}

              <button
                onClick={() => {
                  logout();
                  setCurrentPage('order');
                }}
                className="px-2 py-1 bg-white hover:bg-stone-100 border border-stone-200 text-stone-500 hover:text-stone-800 rounded-lg text-[9px] font-black transition-all cursor-pointer shadow-sm"
              >
                退出
              </button>
            </div>
            </>
          )}

          <div className="text-stone-400 text-[10px] font-medium flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            运行中
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-grow flex p-4 gap-4 overflow-hidden">
        {currentPage === 'order' ? (
          <>
            {/* Left Section (Flat Zodiac) */}
            <div className="w-44 flex flex-col gap-4 shrink-0 min-h-0 relative">
              <section className="bg-white p-4 rounded-2xl shadow-sm border border-stone-200 flex flex-col min-h-0 h-full">
                <div className="mb-2 flex items-center justify-center gap-2">
                  <div className="h-px bg-stone-100 flex-grow"></div>
                  <h2 className="text-[10px] font-bold text-stone-400 uppercase tracking-widest whitespace-nowrap">平肖下单区</h2>
                  <div className="h-px bg-stone-100 flex-grow"></div>
                </div>
                <div id="zodiac-list" onScroll={handleScrollSave('zodiac-list')} className="grid grid-cols-1 gap-y-2 overflow-y-auto pr-1 flex-grow">
                  {zodiacs.map(z => (
                    <div key={z} className="group flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-7 h-7 flex items-center justify-center rounded-lg font-bold text-[10px] border transition-colors shrink-0 ${
                          (zodiacBetAmounts[z] !== undefined && zodiacBetAmounts[z] !== '') || mergedParsedData.zodiacBets[z] !== undefined
                            ? 'bg-stone-800 text-white border-stone-800 shadow-sm'
                            : 'bg-stone-50 text-stone-600 border-stone-100 group-hover:border-stone-300'
                        }`}>
                          {z}
                        </span>
                        <div className="relative flex-grow">
                          <input
                            type="number"
                            min="0"
                            placeholder="金额"
                            value={zodiacBetAmounts[z] !== undefined && zodiacBetAmounts[z] !== '' ? zodiacBetAmounts[z] : (mergedParsedData.zodiacBets[z] || '')}
                            onKeyDown={handleKeyDown}
                            onChange={(e) => {
                              const val = e.target.value === '' ? '' : Number(e.target.value);
                              if (val === '' || val >= 0) {
                                setZodiacBetAmounts(prev => ({ ...prev, [z]: val }));
                              }
                            }}
                            className={`w-full p-1.5 pr-6 border rounded-lg text-[10px] outline-none transition-all ${
                              mergedParsedData.zodiacBets[z] 
                                ? 'bg-amber-50 border-amber-200 focus:ring-amber-200 focus:bg-white' 
                                : 'bg-stone-50 border-stone-100 focus:ring-stone-200 focus:bg-white'
                            }`}
                          />
                          {(zodiacBetAmounts[z] !== undefined && zodiacBetAmounts[z] !== '') || mergedParsedData.zodiacBets[z] ? (
                            <button 
                              onClick={() => {
                                setZodiacBetAmounts(prev => ({ ...prev, [z]: '' }));
                              }}
                              className="absolute right-1 top-1/2 -translate-y-1/2 text-stone-300 hover:text-stone-500 transition-colors"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" x2="9" y1="9" y2="15"/><line x1="9" x2="15" y1="9" y2="15"/></svg>
                            </button>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex justify-between items-center px-1">
                        <span className="text-[8px] text-stone-400">累计:</span>
                        <span className="text-[8px] font-bold text-stone-600">
                          {zodiacCumulativeAmounts[z] || 0}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-2 pt-2 border-t border-stone-100 flex justify-between items-center px-1">
                  <span className="text-[8px] text-stone-400 font-bold">平肖下注总和</span>
                  <span className="text-[9px] font-black text-stone-700">{zodiacBetTotal.toLocaleString()}</span>
                </div>
              </section>
            </div>

            {/* Center Section (Number Grid + Input + Pending) */}
            <div className="flex-grow flex flex-col gap-4 min-w-0">
              <section className="bg-white p-4 rounded-2xl shadow-sm border border-stone-200 flex flex-col min-h-0">
                <div className="mb-2 flex items-center justify-center gap-2">
                  <div className="h-px bg-stone-100 flex-grow"></div>
                  <h1 className="text-sm font-bold tracking-tight text-stone-400 uppercase tracking-widest whitespace-nowrap">特码下单区</h1>
                  <div className="h-px bg-stone-100 flex-grow"></div>
                </div>
                
                <div className="grid grid-cols-12 gap-1 mb-2">
                  {zodiacs.map((zodiac, idx) => (
                    <motion.button
                      key={zodiac}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => selectZodiacColumn(idx)}
                      className={`h-7 w-full flex items-center justify-center rounded-lg text-xs font-bold transition-colors border ${
                        (numbers.filter(n => getZodiacFromNumber(n) === zodiac).every(n => selectedNumbers.has(n) || mergedParsedData.bets[n] !== undefined || mergedParsedData.flatBets[n] !== undefined) || mergedParsedData.zodiacBets[zodiac] !== undefined)
                          ? 'bg-stone-800 text-white border-stone-800 shadow-md'
                          : 'bg-stone-50 text-stone-500 hover:bg-stone-100 border-stone-100'
                      }`}
                    >
                      {zodiac}
                    </motion.button>
                  ))}
                </div>

                <div id="number-grid" onScroll={handleScrollSave('number-grid')} className="grid grid-cols-12 gap-1 overflow-y-auto pr-1">
                  {numbers.map((num) => {
                    const pendingAmt = mergedParsedData.bets[num] || (selectedNumbers.has(num) ? amount : null);
                    const colorClasses = getNumberColor(num);
                    return (
                      <motion.button
                        key={num}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => toggleNumber(num)}
                        id={`btn-num-${num}`}
                        className={`
                          h-10 w-full flex flex-col items-center justify-center rounded-lg transition-colors relative border-2
                          ${(selectedNumbers.has(num) || mergedParsedData.bets[num] !== undefined || mergedParsedData.flatBets[num] !== undefined) 
                            ? `${colorClasses.bg} text-white shadow-md ${colorClasses.border}` 
                            : `bg-white text-stone-500 border-stone-100 hover:bg-stone-50`}
                        `}
                      >
                        {((pendingAmt !== null && pendingAmt !== '') || mergedParsedData.flatBets[num]) && (
                          <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-stone-900 text-[9px] px-1 py-0.5 rounded-full shadow-md z-10 font-black border border-amber-500/50 flex flex-col items-center gap-0">
                            {pendingAmt !== null && pendingAmt !== '' && <span>{pendingAmt}</span>}
                            {mergedParsedData.flatBets[num] && (
                              <span className={`text-[7px] ${pendingAmt !== null && pendingAmt !== '' ? 'border-t border-amber-600/30' : ''} w-full text-center`}>
                                平:{mergedParsedData.flatBets[num]}
                              </span>
                            )}
                          </span>
                        )}
                        <span className="text-xs font-medium leading-tight">{formatNumber(num)}</span>
                        <div className="flex flex-col items-center mt-0.5 leading-none">
                          <span className={`text-[8px] ${top5Numbers.has(num) ? 'text-red-600 font-black' : (selectedNumbers.has(num) ? 'text-stone-300' : 'text-stone-400')}`}>
                            {cumulativeAmounts[num] || 0}
                          </span>
                          {flatNumberCumulativeAmounts[num] > 0 && (
                            <span className="text-[7px] text-blue-500 font-bold">
                              平:{flatNumberCumulativeAmounts[num]}
                            </span>
                          )}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                <div className="mt-2 flex items-center justify-between gap-4 border-t border-stone-100 pt-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => setIsFilterMenuOpen(!isFilterMenuOpen)}
                      className={`w-7 h-7 flex items-center justify-center rounded-full border transition-all ${
                        isFilterMenuOpen 
                        ? 'bg-stone-800 border-stone-800 text-white shadow-md' 
                        : 'bg-white border-stone-200 text-stone-500 hover:border-stone-400'
                      }`}
                      title={isFilterMenuOpen ? "收起筛选" : "展开筛选"}
                    >
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        width="14" height="14" 
                        viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
                        className={`transition-transform duration-200 ${isFilterMenuOpen ? 'rotate-45' : ''}`}
                      >
                        <line x1="12" y1="5" x2="12" y2="19"></line>
                        <line x1="5" y1="12" x2="19" y2="12"></line>
                      </svg>
                    </button>

                    {isFilterMenuOpen && (
                      <motion.div 
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center gap-2 flex-wrap"
                      >
                        <div className="flex bg-stone-100 p-0.5 rounded-full border border-stone-200 shadow-inner">
                          <button
                            onClick={() => {
                              setOddEvenFilter(prev => prev === 'odd' ? null : 'odd');
                              amountInputRef.current?.focus();
                            }}
                            className={`px-3 py-1 rounded-full text-[9px] font-bold transition-all ${
                              oddEvenFilter === 'odd'
                              ? 'bg-stone-800 text-white shadow-md'
                              : 'text-stone-400 hover:text-stone-600'
                            }`}
                          >
                            单
                          </button>
                          <button
                            onClick={() => {
                              setOddEvenFilter(prev => prev === 'even' ? null : 'even');
                              amountInputRef.current?.focus();
                            }}
                            className={`px-3 py-1 rounded-full text-[9px] font-bold transition-all ${
                              oddEvenFilter === 'even'
                              ? 'bg-stone-800 text-white shadow-md'
                              : 'text-stone-400 hover:text-stone-600'
                            }`}
                          >
                            双
                          </button>
                        </div>

                        <div className="flex bg-stone-100 p-0.5 rounded-full border border-stone-200 shadow-inner">
                          <button
                            onClick={() => {
                              setSizeFilter(prev => prev === 'small' ? null : 'small');
                              amountInputRef.current?.focus();
                            }}
                            className={`px-3 py-1 rounded-full text-[9px] font-bold transition-all ${
                              sizeFilter === 'small'
                              ? 'bg-stone-800 text-white shadow-md'
                              : 'text-stone-400 hover:text-stone-600'
                            }`}
                          >
                            小
                          </button>
                          <button
                            onClick={() => {
                              setSizeFilter(prev => prev === 'big' ? null : 'big');
                              amountInputRef.current?.focus();
                            }}
                            className={`px-3 py-1 rounded-full text-[9px] font-bold transition-all ${
                              sizeFilter === 'big'
                              ? 'bg-stone-800 text-white shadow-md'
                              : 'text-stone-400 hover:text-stone-600'
                            }`}
                          >
                            大
                          </button>
                        </div>

                        <div className="flex bg-stone-100 p-0.5 rounded-full border border-stone-200 shadow-inner">
                          <button
                            onClick={() => {
                              setColorFilter(prev => prev === 'red' ? null : 'red');
                              amountInputRef.current?.focus();
                            }}
                            className={`px-2.5 py-1 rounded-full text-[9px] font-bold transition-all ${
                              colorFilter === 'red'
                              ? 'bg-red-500 text-white shadow-md'
                              : 'text-red-400 hover:text-red-600'
                            }`}
                          >
                            红
                          </button>
                          <button
                            onClick={() => {
                              setColorFilter(prev => prev === 'green' ? null : 'green');
                              amountInputRef.current?.focus();
                            }}
                            className={`px-2.5 py-1 rounded-full text-[9px] font-bold transition-all ${
                              colorFilter === 'green'
                              ? 'bg-emerald-500 text-white shadow-md'
                              : 'text-emerald-400 hover:text-emerald-600'
                            }`}
                          >
                            绿
                          </button>
                          <button
                            onClick={() => {
                              setColorFilter(prev => prev === 'blue' ? null : 'blue');
                              amountInputRef.current?.focus();
                            }}
                            className={`px-2.5 py-1 rounded-full text-[9px] font-bold transition-all ${
                              colorFilter === 'blue'
                              ? 'bg-blue-500 text-white shadow-md'
                              : 'text-blue-400 hover:text-blue-600'
                            }`}
                          >
                            蓝
                          </button>
                        </div>

                        <div className="flex bg-stone-100 p-0.5 rounded-full border border-stone-200 shadow-inner">
                          <button
                            onClick={() => {
                              setDomesticWildFilter(prev => prev === 'domestic' ? null : 'domestic');
                              amountInputRef.current?.focus();
                            }}
                            className={`px-2.5 py-1 rounded-full text-[9px] font-bold transition-all ${
                              domesticWildFilter === 'domestic'
                              ? 'bg-stone-800 text-white shadow-md'
                              : 'text-stone-400 hover:text-stone-600'
                            }`}
                          >
                            家
                          </button>
                          <button
                            onClick={() => {
                              setDomesticWildFilter(prev => prev === 'wild' ? null : 'wild');
                              amountInputRef.current?.focus();
                            }}
                            className={`px-2.5 py-1 rounded-full text-[9px] font-bold transition-all ${
                              domesticWildFilter === 'wild'
                              ? 'bg-stone-800 text-white shadow-md'
                              : 'text-stone-400 hover:text-stone-600'
                            }`}
                          >
                            野
                          </button>
                        </div>

                        <div className="flex bg-stone-100 p-0.5 rounded-full border border-stone-200 shadow-inner">
                          <button
                            onClick={() => {
                              setMaleFemaleFilter(prev => prev === 'male' ? null : 'male');
                              amountInputRef.current?.focus();
                            }}
                            className={`px-2.5 py-1 rounded-full text-[9px] font-bold transition-all ${
                              maleFemaleFilter === 'male'
                              ? 'bg-stone-800 text-white shadow-md'
                              : 'text-stone-400 hover:text-stone-600'
                            }`}
                          >
                            男
                          </button>
                          <button
                            onClick={() => {
                              setMaleFemaleFilter(prev => prev === 'female' ? null : 'female');
                              amountInputRef.current?.focus();
                            }}
                            className={`px-2.5 py-1 rounded-full text-[9px] font-bold transition-all ${
                              maleFemaleFilter === 'female'
                              ? 'bg-stone-800 text-white shadow-md'
                              : 'text-stone-400 hover:text-stone-600'
                            }`}
                          >
                            女
                          </button>
                        </div>

                        <div className="flex bg-stone-100 p-0.5 rounded-full border border-stone-200 shadow-inner">
                          <button
                            onClick={() => {
                              setHeavenEarthFilter(prev => prev === 'heaven' ? null : 'heaven');
                              amountInputRef.current?.focus();
                            }}
                            className={`px-2.5 py-1 rounded-full text-[9px] font-bold transition-all ${
                              heavenEarthFilter === 'heaven'
                              ? 'bg-stone-800 text-white shadow-md'
                              : 'text-stone-400 hover:text-stone-600'
                            }`}
                          >
                            天
                          </button>
                          <button
                            onClick={() => {
                              setHeavenEarthFilter(prev => prev === 'earth' ? null : 'earth');
                              amountInputRef.current?.focus();
                            }}
                            className={`px-2.5 py-1 rounded-full text-[9px] font-bold transition-all ${
                              heavenEarthFilter === 'earth'
                              ? 'bg-stone-800 text-white shadow-md'
                              : 'text-stone-400 hover:text-stone-600'
                            }`}
                          >
                            地
                          </button>
                        </div>

                        <div className="flex bg-stone-100 p-0.5 rounded-full border border-stone-200 shadow-inner">
                          <button
                            onClick={() => {
                              setLuckyUnluckyFilter(prev => prev === 'lucky' ? null : 'lucky');
                              amountInputRef.current?.focus();
                            }}
                            className={`px-2.5 py-1 rounded-full text-[9px] font-bold transition-all ${
                              luckyUnluckyFilter === 'lucky'
                              ? 'bg-stone-800 text-white shadow-md'
                              : 'text-stone-400 hover:text-stone-600'
                            }`}
                          >
                            吉
                          </button>
                          <button
                            onClick={() => {
                              setLuckyUnluckyFilter(prev => prev === 'unlucky' ? null : 'unlucky');
                              amountInputRef.current?.focus();
                            }}
                            className={`px-2.5 py-1 rounded-full text-[9px] font-bold transition-all ${
                              luckyUnluckyFilter === 'unlucky'
                              ? 'bg-stone-800 text-white shadow-md'
                              : 'text-stone-400 hover:text-stone-600'
                            }`}
                          >
                            凶
                          </button>
                        </div>

                        <div className="flex bg-stone-100 p-0.5 rounded-full border border-stone-200 shadow-inner">
                          <button
                            onClick={() => {
                              setSumOddEvenFilter(prev => prev === 'odd' ? null : 'odd');
                              amountInputRef.current?.focus();
                            }}
                            className={`px-2 py-1 rounded-full text-[9px] font-bold transition-all ${
                              sumOddEvenFilter === 'odd'
                              ? 'bg-stone-800 text-white shadow-md'
                              : 'text-stone-400 hover:text-stone-600'
                            }`}
                          >
                            合单
                          </button>
                          <button
                            onClick={() => {
                              setSumOddEvenFilter(prev => prev === 'even' ? null : 'even');
                              amountInputRef.current?.focus();
                            }}
                            className={`px-2 py-1 rounded-full text-[9px] font-bold transition-all ${
                              sumOddEvenFilter === 'even'
                              ? 'bg-stone-800 text-white shadow-md'
                              : 'text-stone-400 hover:text-stone-600'
                            }`}
                          >
                            合双
                          </button>
                        </div>

                        <div className="flex bg-stone-100 p-0.5 rounded-full border border-stone-200 shadow-inner">
                          {Object.keys(fiveElements).map(element => (
                            <button
                              key={element}
                              onClick={() => {
                                setFiveElementFilter(prev => prev === element ? null : element);
                                amountInputRef.current?.focus();
                              }}
                              className={`px-2 py-1 rounded-full text-[9px] font-bold transition-all ${
                                fiveElementFilter === element
                                ? 'bg-stone-800 text-white shadow-md'
                                : 'text-stone-400 hover:text-stone-600'
                              }`}
                            >
                              {element}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                    
                    <button
                      onClick={() => {
                        clearAllSelections();
                        setOddEvenFilter(null);
                        setColorFilter(null);
                        setSizeFilter(null);
                        setDomesticWildFilter(null);
                        setMaleFemaleFilter(null);
                        setHeavenEarthFilter(null);
                        setLuckyUnluckyFilter(null);
                        setSumOddEvenFilter(null);
                        setFiveElementFilter(null);
                      }}
                      className="px-2 py-1.5 text-[9px] font-bold text-red-500 hover:bg-red-50 rounded-full transition-colors flex items-center gap-1 border border-transparent hover:border-red-100"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
                      重置
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      id="confirm-button"
                      onClick={handleAddToPending}
                      className="px-6 py-2 bg-stone-800 text-white rounded-xl shadow-lg hover:bg-stone-900 active:scale-95 transition-all font-bold text-xs tracking-wide"
                    >
                      确认
                    </button>
                    <button
                      onClick={handleConfirmBets}
                      className="px-6 py-2 bg-emerald-600 text-white rounded-xl shadow-lg hover:bg-emerald-700 active:scale-95 transition-all font-bold text-xs tracking-wide flex items-center gap-2"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                      下单
                    </button>
                    <div className="relative w-32">
                      <input
                        id="amount-input"
                        ref={amountInputRef}
                        type="number"
                        min="0"
                        placeholder="输入金额"
                        value={amount}
                        onKeyDown={handleKeyDown}
                        onChange={(e) => {
                          const val = e.target.value === '' ? '' : Number(e.target.value);
                          if (val === '' || val >= 0) setAmount(val);
                        }}
                        className="w-full p-2 pr-8 bg-white border border-stone-200 rounded-xl shadow-sm focus:ring-2 focus:ring-stone-200 focus:border-stone-400 outline-none transition-all text-stone-700 text-xs font-medium"
                      />
                      {amount !== '' && (
                        <button
                          onClick={() => setAmount('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-300 hover:text-stone-500"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" x2="9" y1="9" y2="15"/><line x1="9" x2="15" y1="9" y2="15"/></svg>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Basket Selector Row */}
                <div className="mt-2 pt-2 border-t border-stone-100 flex items-center gap-2">
                  <span className="text-[9px] font-bold text-stone-400 uppercase tracking-widest shrink-0">篮子</span>
                  <div
                    ref={dragScrollOrder.ref}
                    className="flex-1 overflow-x-auto scrollbar-hide cursor-grab select-none"
                    onWheel={(e) => {
                      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                        e.preventDefault();
                        e.currentTarget.scrollLeft += e.deltaY;
                      }
                    }}
                    onMouseDown={dragScrollOrder.onMouseDown}
                    onMouseMove={dragScrollOrder.onMouseMove}
                    onMouseUp={dragScrollOrder.onMouseUp}
                    onMouseLeave={dragScrollOrder.onMouseLeave}
                  >
                    <div className="flex bg-stone-100 p-1 rounded-xl w-max">
                      {baskets.map(b => {
                        const isEditing = editingBasketId === b;
                        const displayName = getBasketDisplayName(b);
                        return isEditing ? (
                          <input
                            key={b}
                            autoFocus
                            type="text"
                            value={editingBasketName}
                            onClick={(e) => e.stopPropagation()}
                            onBlur={() => handleRenameBasket(b, editingBasketName)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleRenameBasket(b, editingBasketName);
                              } else if (e.key === 'Escape') {
                                setEditingBasketId(null);
                              }
                            }}
                            onChange={(e) => setEditingBasketName(e.target.value)}
                            className="px-2 py-0.5 w-16 bg-white border border-stone-300 rounded text-[10px] font-bold text-stone-950 focus:outline-none"
                            maxLength={12}
                          />
                        ) : (
                          <button
                            key={b}
                            onClick={() => setSelectedBasketId(b)}
                            onDoubleClick={(e) => {
                              e.stopPropagation();
                              setEditingBasketId(b);
                              setEditingBasketName(basketPresets[b]?.name || '');
                            }}
                            className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all whitespace-nowrap ${selectedBasketId === b ? 'bg-white text-stone-950 shadow-sm' : 'text-stone-400 hover:text-stone-600'}`}
                            title="双击可重命名"
                          >
                            {displayName}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>

              <div className="flex gap-4 flex-grow min-h-0">
                <section className="relative flex-grow min-h-0">
                  <div
                    ref={inputScrollRef}
                    className="absolute inset-0 m-0 p-3 pointer-events-none whitespace-pre-wrap break-words text-sm leading-6 tracking-normal text-transparent overflow-y-scroll border border-transparent rounded-xl font-mono scrollbar-hide"
                    style={textInputStyle}
                    aria-hidden="true"
                  >
                    {highlightedInput}
                    {/* Add an extra character to ensure scroll height matches if ending with newline */}
                    {inputText.endsWith('\n') ? '\n ' : ''}
                  </div>
                  <textarea
                    id="input-textarea"
                    ref={textareaRef}
                    placeholder="输入备注或格式如 '鼠狗虎各20' 或 '47.48.23各20'..."
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onScroll={handleInputScroll}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleAddToPending();
                      }
                    }}
                    onContextMenu={async (e) => {
                      e.preventDefault();
                      console.log('主输入框：右键点击');

                      // 保存 textarea 引用，因为 e.currentTarget 在异步后会变成 null
                      const textarea = e.currentTarget;

                      try {
                        const text = await navigator.clipboard.readText();
                        console.log('主输入框：成功读取剪贴板:', text);
                        insertTextAtCursor(textarea, text);
                      } catch (err) {
                        console.error('主输入框：无法读取剪贴板:', err);
                        alert('无法读取剪贴板。请检查浏览器权限设置，或使用 Ctrl+V 粘贴。');
                      }
                    }}
                    className="w-full h-full m-0 p-3 bg-transparent border border-stone-200 rounded-xl shadow-sm focus:ring-2 focus:ring-stone-200 focus:border-stone-400 outline-none transition-all resize-none text-stone-700 text-sm leading-6 tracking-normal relative z-10 font-mono overflow-y-scroll scrollbar-hide appearance-none"
                    style={textInputStyle}
                  />
                  {inputText && (
                    <button 
                      onClick={() => setInputText('')}
                      className="absolute right-3 top-3 p-1.5 bg-stone-100 hover:bg-stone-200 text-stone-500 rounded-lg transition-colors shadow-sm z-20"
                      title="清除内容"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                  )}
                </section>

                <div className="w-80 shrink-0 flex flex-col relative">
                  <motion.section 
                    layout
                    initial={false}
                    animate={isPendingExpanded ? {
                      position: 'absolute',
                      bottom: 0,
                      right: 0,
                      width: '25vw',
                      height: '60vh',
                      zIndex: 100,
                      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
                    } : {
                      position: 'relative',
                      width: '100%',
                      height: '100%',
                      zIndex: 1,
                      boxShadow: 'none'
                    }}
                    className="bg-white p-4 rounded-2xl border border-stone-200 flex flex-col min-h-0"
                  >
                    <div className="mb-2 flex items-center justify-center gap-2">
                      <div className="h-px bg-stone-100 flex-grow"></div>
                      <h2 className="text-[10px] font-bold text-stone-400 uppercase tracking-widest whitespace-nowrap">待确认注单</h2>
                      <div className="flex items-center gap-1">
                        {pendingBets.length > 0 && (
                          <button 
                            onClick={clearAllPendingBets}
                            className="p-1 bg-stone-100 hover:bg-red-50 text-stone-400 hover:text-red-500 rounded-lg transition-all shadow-sm"
                            title="清空所有注单"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                          </button>
                        )}
                        <button 
                          onClick={() => setIsPendingExpanded(!isPendingExpanded)}
                          className="p-1 bg-stone-100 hover:bg-stone-200 text-stone-400 hover:text-stone-600 rounded-lg transition-all shadow-sm"
                          title={isPendingExpanded ? "收起预览" : "放大预览"}
                        >
                          <svg 
                            xmlns="http://www.w3.org/2000/svg" 
                            width="12" height="12" 
                            viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                            className={`transition-transform duration-200 ${isPendingExpanded ? 'rotate-180' : ''}`}
                          >
                            <polyline points="18 15 12 9 6 15"></polyline>
                          </svg>
                        </button>
                      </div>
                      <div className="h-px bg-stone-100 flex-grow"></div>
                    </div>
                    
                    <div 
                      id="order-output-container"
                      onScroll={handleScrollSave('order-output-container')}
                      className="flex-grow bg-stone-50 border border-stone-100 rounded-xl p-2 overflow-y-auto flex flex-col gap-1 mb-3"
                    >
                          {pendingBets.length === 0 ? (
                            <div className="h-full flex items-center justify-center">
                              <span className="text-stone-400 text-[10px] italic">暂无内容...</span>
                            </div>
                          ) : (
                            pendingBets.map((item) => (
                              <CollapsibleBetItem
                                key={item.id}
                                item={item}
                                onDelete={deletePendingBet}
                                renderHighlightedText={renderHighlightedText}
                              />
                            ))
                          )}
                        </div>

                        <div className="flex flex-col gap-2">
                          <div className="flex items-center justify-between px-1">
                            <span className="text-[9px] text-stone-400 font-bold uppercase tracking-wider">当前小计</span>
                            <span className="text-xs font-black text-stone-950">¥ {currentPendingTotal.toLocaleString()}</span>
                          </div>
                        </div>
                    </motion.section>
                </div>
              </div>
            </div>

            {/* Right Section (Flat Tail + Multi Zodiac + Preview) */}
            <div className="w-60 flex flex-col gap-4 shrink-0 min-h-0 relative">
              <section className="bg-white p-3 rounded-2xl shadow-sm border border-stone-200 flex flex-col min-h-0 flex-[2.5]">
                <div className="mb-2 flex items-center justify-center gap-2">
                  <div className="h-px bg-stone-100 flex-grow"></div>
                  <h2 className="text-[10px] font-bold text-stone-400 uppercase tracking-widest whitespace-nowrap">平尾下单区</h2>
                  <div className="h-px bg-stone-100 flex-grow"></div>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-2 pr-1 flex-grow">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(t => (
                    <div key={t} className="group flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-7 h-7 flex items-center justify-center rounded-lg font-bold text-[10px] border transition-colors shrink-0 ${
                          (tailBetAmounts[t] !== undefined && tailBetAmounts[t] !== '') || mergedParsedData.tailBets[t] !== undefined
                            ? 'bg-stone-800 text-white border-stone-800 shadow-sm'
                            : 'bg-stone-50 text-stone-600 border-stone-100 group-hover:border-stone-300'
                        }`}>
                          {t}尾
                        </span>
                        <div className="relative flex-grow">
                          <input
                            type="number"
                            min="0"
                            placeholder="金额"
                            value={tailBetAmounts[t] !== undefined && tailBetAmounts[t] !== '' ? tailBetAmounts[t] : (mergedParsedData.tailBets[t] || '')}
                            onKeyDown={handleKeyDown}
                            onChange={(e) => {
                              const val = e.target.value === '' ? '' : Number(e.target.value);
                              if (val === '' || val >= 0) {
                                setTailBetAmounts(prev => ({ ...prev, [t]: val }));
                              }
                            }}
                            className={`w-full p-1.5 pr-6 border rounded-lg text-[10px] outline-none transition-all ${
                              mergedParsedData.tailBets[t] 
                                ? 'bg-amber-50 border-amber-200 focus:ring-amber-200 focus:bg-white' 
                                : 'bg-stone-50 border-stone-100 focus:ring-stone-200 focus:bg-white'
                            }`}
                          />
                          {(tailBetAmounts[t] !== undefined && tailBetAmounts[t] !== '') || mergedParsedData.tailBets[t] ? (
                            <button 
                              onClick={() => {
                                setTailBetAmounts(prev => ({ ...prev, [t]: '' }));
                              }}
                              className="absolute right-1 top-1/2 -translate-y-1/2 text-stone-300 hover:text-stone-500 transition-colors"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" x2="9" y1="9" y2="15"/><line x1="9" x2="15" y1="9" y2="15"/></svg>
                            </button>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex justify-between items-center px-1">
                        <span className="text-[8px] text-stone-400">累计:</span>
                        <span className="text-[8px] font-bold text-stone-600">
                          {tailCumulativeAmounts[t] || 0}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-2 pt-2 border-t border-stone-100 flex justify-between items-center px-1">
                  <span className="text-[8px] text-stone-400 font-bold">平尾下注总和</span>
                  <span className="text-[9px] font-black text-stone-700">{tailBetTotal.toLocaleString()}</span>
                </div>
              </section>

              <section className="bg-white p-3 rounded-2xl shadow-sm border border-stone-200 flex flex-col min-h-0 flex-none">
                <div className="mb-2 flex items-center justify-center gap-2">
                  <div className="h-px bg-stone-100 flex-grow"></div>
                  <h2 className="text-[10px] font-bold text-stone-400 uppercase tracking-widest whitespace-nowrap">连肖下单区</h2>
                  <div className="h-px bg-stone-100 flex-grow"></div>
                </div>
                <div className="flex flex-col gap-2 pr-1">
                  <div className="flex flex-wrap gap-1">
                    {zodiacs.map(z => (
                      <button
                        key={z}
                        onClick={() => {
                          setMultiZodiacSelection(prev => 
                            prev.includes(z) ? prev.filter(item => item !== z) : [...prev, z]
                          );
                        }}
                        className={`px-2 py-1 rounded-lg text-[9px] font-bold transition-all border ${
                          (multiZodiacSelection.includes(z) || 
                           mergedParsedData.multiZodiacBets.some(b => b.zodiacs.includes(z)) ||
                           mergedParsedData.sixZodiacBets.some(b => b.zodiacs.includes(z)) ||
                           mergedParsedData.fiveZodiacBets.some(b => b.zodiacs.includes(z)) ||
                           mergedParsedData.fourZodiacBets.some(b => b.zodiacs.includes(z)))
                            ? 'bg-stone-800 text-white border-stone-800 shadow-sm'
                            : 'bg-stone-50 text-stone-600 border-stone-100 hover:border-stone-300'
                        }`}
                      >
                        {z}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="relative flex-grow">
                      <input
                        type="number"
                        min="0"
                        placeholder="金额"
                        value={multiZodiacAmount}
                        onKeyDown={handleKeyDown}
                        onChange={(e) => {
                          const val = e.target.value === '' ? '' : Number(e.target.value);
                          if (val === '' || val >= 0) setMultiZodiacAmount(val);
                        }}
                        className="w-full p-1.5 pr-6 bg-stone-50 border border-stone-100 rounded-lg focus:ring-2 focus:ring-stone-200 focus:bg-white outline-none transition-all text-stone-700 text-[10px] font-medium"
                      />
                    </div>
                    <button
                      onClick={() => {
                        if (multiZodiacSelection.length < 2) {
                          alert('连肖至少选择2个生肖');
                          return;
                        }
                        if (multiZodiacAmount === '' || multiZodiacAmount <= 0) {
                          alert('请输入有效的连肖金额');
                          return;
                        }
                        handleAddToPending();
                      }}
                      className="px-3 py-1.5 bg-stone-800 text-white rounded-lg shadow-md hover:bg-stone-900 active:scale-95 transition-all font-bold text-[10px]"
                    >
                      添加
                    </button>
                  </div>
                  {multiZodiacSelection.length > 0 && (
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[8px] text-stone-400">已选: {multiZodiacSelection.length} 肖</span>
                      <button
                        onClick={() => setMultiZodiacSelection([])}
                        className="text-[8px] text-red-400 hover:text-red-600 font-bold"
                      >
                        清空
                      </button>
                    </div>
                  )}
                </div>
                <div className="mt-2 pt-2 border-t border-stone-100 flex justify-between items-center px-1">
                  <span className="text-[8px] text-stone-400 font-bold">连肖下注总和</span>
                  <span className="text-[9px] font-black text-stone-700">{multiZodiacBetTotal.toLocaleString()}</span>
                </div>
              </section>

              <motion.section 
                layout
                initial={false}
                animate={isCombinationExpanded ? {
                  position: 'absolute',
                  bottom: 0,
                  right: 0,
                  width: '25vw',
                  height: '60vh',
                  zIndex: 100,
                  boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
                } : {
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  zIndex: 1,
                  boxShadow: 'none'
                }}
                className="bg-white p-4 rounded-2xl shadow-sm border border-stone-200 flex flex-col min-h-0 flex-[2]"
              >
                <div className="mb-2 flex items-center justify-center gap-2">
                  <div className="h-px bg-stone-100 flex-grow"></div>
                  <h2 className="text-[11px] font-bold text-stone-400 uppercase tracking-widest whitespace-nowrap">组合下注预览</h2>
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => setIsCombinationExpanded(!isCombinationExpanded)}
                      className="p-1 bg-stone-100 hover:bg-stone-200 text-stone-400 hover:text-stone-600 rounded-lg transition-all shadow-sm"
                      title={isCombinationExpanded ? "收起预览" : "放大预览"}
                    >
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        width="12" height="12" 
                        viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                        className={`transition-transform duration-200 ${isCombinationExpanded ? 'rotate-180' : ''}`}
                      >
                        <polyline points="18 15 12 9 6 15"></polyline>
                      </svg>
                    </button>
                  </div>
                  <div className="h-px bg-stone-100 flex-grow"></div>
                </div>
                <div className="flex flex-col gap-2 overflow-y-auto pr-1">
                  {mergedParsedData.multiZodiacBets.length === 0 && 
                   mergedParsedData.multiTailBets.length === 0 && 
                   mergedParsedData.fiveZodiacBets.length === 0 && 
                   mergedParsedData.fourZodiacBets.length === 0 && 
                   mergedParsedData.sixZodiacBets.length === 0 && 
                   mergedParsedData.notInBets.length === 0 && 
                   Object.keys(mergedParsedData.teXiaoBets || {}).length === 0 &&
                   Object.keys(mergedParsedData.specialAttributeBets || {}).length === 0 &&
                   mergedParsedData.combinationWinBets.length === 0 && (
                    <div className="h-full flex items-center justify-center py-4">
                      <span className="text-[10px] text-stone-300 italic">暂无识别内容...</span>
                    </div>
                  )}
                  {mergedParsedData.combinationWinBets.length > 0 && (
                    <div className="p-1.5 bg-rose-50 rounded-lg border border-rose-100">
                      <div className="text-[11px] font-bold text-rose-600 uppercase mb-0.5">识别到中中:</div>
                      <div className="flex flex-col gap-0.5">
                        {mergedParsedData.combinationWinBets.map((bet, idx) => (
                          <CollapsibleCombinationBet key={idx} bet={bet} />
                        ))}
                      </div>
                    </div>
                  )}
                  {mergedParsedData.multiZodiacBets.length > 0 && (
                    <div className="p-1.5 bg-amber-50 rounded-lg border border-amber-100">
                      <div className="text-[11px] font-bold text-amber-600 uppercase mb-0.5">识别到连肖:</div>
                      <div className="flex flex-col gap-0.5">
                        {mergedParsedData.multiZodiacBets.map((bet, idx) => (
                          <CollapsibleMultiZodiacBet key={idx} bet={bet} />
                        ))}
                      </div>
                    </div>
                  )}
                  {mergedParsedData.multiTailBets.length > 0 && (
                    <div className="p-1.5 bg-indigo-50 rounded-lg border border-indigo-100">
                      <div className="text-[11px] font-bold text-indigo-600 uppercase mb-0.5">识别到连尾:</div>
                      <div className="flex flex-col gap-0.5">
                        {mergedParsedData.multiTailBets.map((bet, idx) => (
                          <div key={idx} className="flex justify-between items-center text-[12px]">
                            <span className="text-stone-700 font-bold">{bet.zodiacs.join('')}尾</span>
                            <span className="text-indigo-600 font-black">¥{bet.amount}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {mergedParsedData.fiveZodiacBets.length > 0 && (
                    <div className="p-1.5 bg-purple-50 rounded-lg border border-purple-100">
                      <div className="text-[11px] font-bold text-purple-600 uppercase mb-0.5">识别到五中:</div>
                      <div className="flex flex-col gap-0.5">
                        {mergedParsedData.fiveZodiacBets.map((bet, idx) => (
                          <CollapsibleMultiZodiacBet key={idx} bet={bet} />
                        ))}
                      </div>
                    </div>
                  )}
                  {mergedParsedData.fourZodiacBets.length > 0 && (
                    <div className="p-1.5 bg-blue-50 rounded-lg border border-blue-100">
                      <div className="text-[11px] font-bold text-blue-600 uppercase mb-0.5">识别到四中:</div>
                      <div className="flex flex-col gap-0.5">
                        {mergedParsedData.fourZodiacBets.map((bet, idx) => (
                          <CollapsibleMultiZodiacBet key={idx} bet={bet} />
                        ))}
                      </div>
                    </div>
                  )}
                  {mergedParsedData.sixZodiacBets.length > 0 && (
                    <div className="p-1.5 bg-emerald-50 rounded-lg border border-emerald-100">
                      <div className="text-[11px] font-bold text-emerald-600 uppercase mb-0.5">识别到六中:</div>
                      <div className="flex flex-col gap-0.5">
                        {mergedParsedData.sixZodiacBets.map((bet, idx) => (
                          <CollapsibleMultiZodiacBet key={idx} bet={bet} />
                        ))}
                      </div>
                    </div>
                  )}
                  {mergedParsedData.notInBets.length > 0 && (
                    <div className="p-1.5 bg-rose-50 rounded-lg border border-rose-100">
                      <div className="text-[9px] font-bold text-rose-600 uppercase mb-0.5">识别到不中:</div>
                      <div className="flex flex-col gap-0.5">
                        {mergedParsedData.notInBets.map((bet, idx) => (
                          <div key={idx} className="flex justify-between items-center text-[10px]">
                            <span className="text-stone-700 font-bold">{bet.x}不中 {bet.numbers.map(n => formatNumber(n)).join('-')}</span>
                            <span className="text-rose-600 font-black">¥{bet.amount}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {mergedParsedData.specialAttributeBets && Object.keys(mergedParsedData.specialAttributeBets).length > 0 && (
                    <div className="p-1.5 bg-cyan-50 rounded-lg border border-cyan-100">
                      <div className="text-[11px] font-bold text-cyan-600 uppercase mb-0.5">识别到特码属性:</div>
                      <div className="flex flex-col gap-0.5">
                        {Object.entries(mergedParsedData.specialAttributeBets).map(([attr, amt], idx) => (
                          <div key={idx} className="flex justify-between items-center text-[12px]">
                            <span className="text-stone-700 font-bold">{attr}</span>
                            <span className="text-cyan-600 font-black">¥{amt}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {mergedParsedData.teXiaoBets && Object.keys(mergedParsedData.teXiaoBets).length > 0 && (
                    <div className="p-1.5 bg-orange-50 rounded-lg border border-orange-100">
                      <div className="text-[9px] font-bold text-orange-600 uppercase mb-0.5">识别到特肖:</div>
                      <div className="flex flex-col gap-0.5">
                        {Object.entries(mergedParsedData.teXiaoBets).map(([z, amt], idx) => (
                          <div key={idx} className="flex justify-between items-center text-[10px]">
                            <span className="text-stone-700 font-bold">{z}</span>
                            <span className="text-orange-600 font-black">¥{amt}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </motion.section>
            </div>
          </>
        ) : currentPage === 'draw' ? (
          /* Draw Page (开奖页) */
          <div className="flex-grow flex flex-col gap-4 overflow-hidden">
            <div className="flex justify-between items-center shrink-0">
              <div className="flex flex-col">
                <h1 className="text-xl font-bold text-stone-950">开奖号码设置</h1>
                <p className="text-stone-400 text-xs">锁定号码后，注单确认页将自动高亮对应彩种的中奖号码</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    const allLocked = lotteryTypes.every(type => isDrawLocked[type]);
                    const newLockedState = { ...isDrawLocked };
                    lotteryTypes.forEach(type => {
                      newLockedState[type] = !allLocked;
                    });
                    setIsDrawLocked(newLockedState);
                  }}
                  className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-600 rounded-lg text-xs font-medium transition-colors border border-stone-200"
                >
                  {lotteryTypes.every(type => isDrawLocked[type]) ? '一键解锁' : '一键锁定'}
                </button>
                <button
                  onClick={() => {
                    const newDrawNumbers = { ...drawNumbers };
                    lotteryTypes.forEach(type => {
                      newDrawNumbers[type] = Array(7).fill('');
                    });
                    setDrawNumbers(newDrawNumbers);
                  }}
                  className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-600 rounded-lg text-xs font-medium transition-colors border border-stone-200"
                >
                  重置全部彩种
                </button>
              </div>
            </div>

            <div id="draw-scroller" onScroll={handleScrollSave('draw-scroller')} className="flex-grow overflow-y-auto pr-2">
              <div className="grid grid-cols-2 gap-4">
                {lotteryTypes.map(type => (
                  <div key={type} className="bg-white p-4 rounded-2xl shadow-sm border border-stone-200 flex flex-col gap-4 relative overflow-hidden">
                    {/* Background Label */}
                    <div className="absolute -right-2 -top-2 text-stone-50 font-black text-6xl pointer-events-none select-none">
                      {type}
                    </div>

                    <div className="flex items-center justify-between relative z-10">
                      <div className="flex items-center gap-2">
                        <span className="w-8 h-8 bg-stone-950 text-white rounded-xl flex items-center justify-center font-bold text-sm shadow-md">
                          {type[0]}
                        </span>
                        <div>
                          <h2 className="text-sm font-bold text-stone-950">{type}</h2>
                          <span className={`text-[8px] font-bold uppercase tracking-widest ${isDrawLocked[type] ? 'text-amber-500' : 'text-stone-400'}`}>
                            {isDrawLocked[type] ? '● 已锁定' : '○ 待录入'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          disabled={isDrawLocked[type] || fetchingDraw[type]}
                          onClick={() => handleFetchDraw(type)}
                          className={`px-3 py-1.5 rounded-lg transition-all text-xs font-bold flex items-center gap-1.5 shadow-sm ${(isDrawLocked[type] || fetchingDraw[type]) ? 'bg-stone-100 text-stone-300 cursor-not-allowed' : 'bg-sky-500 text-white hover:bg-sky-600 active:bg-sky-700'}`}
                          title="拉取开奖号码"
                        >
                          {fetchingDraw[type] ? (
                            <>
                              <svg className="animate-spin" xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.55"/></svg>
                              拉取中
                            </>
                          ) : (
                            <>
                              <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 13v8l-4-4"/><path d="M12 13v8l4-4"/><path d="M20 9a8 8 0 1 0-16 0"/><path d="M4 9h4l2-3 2 3h4"/></svg>
                              拉取
                            </>
                          )}
                        </button>
                        <button
                          disabled={isDrawLocked[type]}
                          onClick={() => {
                            const newDraw = { ...drawNumbers };
                            newDraw[type] = Array(7).fill('');
                            setDrawNumbers(newDraw);
                          }}
                          className={`p-1.5 rounded-lg transition-all ${isDrawLocked[type] ? 'text-stone-300 cursor-not-allowed opacity-50' : 'text-stone-300 hover:bg-stone-50 hover:text-stone-500'}`}
                          title="重置"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                        </button>
                        <button 
                          onClick={() => {
                            const newLocked = { ...isDrawLocked };
                            newLocked[type] = !newLocked[type];
                            setIsDrawLocked(newLocked);
                          }}
                          className={`px-4 py-1.5 rounded-lg transition-all text-xs font-bold flex items-center gap-1.5 shadow-sm ${isDrawLocked[type] ? 'bg-amber-500 text-white hover:bg-amber-600' : 'bg-stone-800 text-white hover:bg-stone-900'}`}
                        >
                          {isDrawLocked[type] ? '解锁' : '锁定'}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 relative z-10">
                      <div className="flex-grow grid grid-cols-6 gap-3">
                        {drawNumbers[type].slice(0, 6).map((num, idx) => (
                          <div key={idx} className="flex flex-col items-center gap-2">
                            <div className="relative group w-16 h-16">
                              <input
                                type="text"
                                inputMode="numeric"
                                readOnly={isDrawLocked[type]}
                                value={num === '' ? '' : formatNumber(num)}
                                onChange={(e) => {
                                  if (isDrawLocked[type]) return;
                                  const rawVal = e.target.value.replace(/\D/g, '');
                                  const val = rawVal === '' ? '' : Number(rawVal);
                                  // Allow 0 to clear the field, or 1-49
                                  if (val === '' || (val >= 0 && val <= 49)) {
                                    const newDraw = { ...drawNumbers };
                                    newDraw[type][idx] = (val === 0 || val === '') ? '' : val;
                                    setDrawNumbers(newDraw);
                                  }
                                }}
                                className={`
                                  w-full h-full rounded-full border-4 text-center text-xl font-black outline-none transition-all
                                  ${num ? `${getNumberColor(num).bg} ${getNumberColor(num).border} text-white shadow-md` : 'bg-stone-50 border-stone-100 text-stone-400 focus:border-stone-300'}
                                  ${isDrawLocked[type] ? 'cursor-not-allowed opacity-80' : 'cursor-text'}
                                `}
                              />
                              {num !== '' && !isDrawLocked[type] && (
                                <button
                                  onClick={() => {
                                    const newDraw = { ...drawNumbers };
                                    newDraw[type][idx] = '';
                                    setDrawNumbers(newDraw);
                                  }}
                                  className="absolute -top-1 -right-1 w-5 h-5 bg-stone-800 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                                </button>
                              )}
                            </div>
                            <span className={`text-sm font-black ${num ? 'text-stone-700' : 'text-stone-200'}`}>
                              {getZodiacFromNumber(num) || '—'}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="w-0.5 h-16 bg-stone-300 shadow-sm"></div>

                      <div className="flex flex-col items-center gap-2">
                        <div className="relative group w-16 h-16">
                          <input
                            type="text"
                            inputMode="numeric"
                            readOnly={isDrawLocked[type]}
                            value={drawNumbers[type][6] === '' ? '' : formatNumber(drawNumbers[type][6])}
                            onChange={(e) => {
                              if (isDrawLocked[type]) return;
                              const rawVal = e.target.value.replace(/\D/g, '');
                              const val = rawVal === '' ? '' : Number(rawVal);
                              // Allow 0 to clear the field, or 1-49
                              if (val === '' || (val >= 0 && val <= 49)) {
                                const newDraw = { ...drawNumbers };
                                newDraw[type][6] = (val === 0 || val === '') ? '' : val;
                                setDrawNumbers(newDraw);
                              }
                            }}
                            className={`
                              w-full h-full rounded-full border-4 text-center text-xl font-black outline-none transition-all
                              ${drawNumbers[type][6] ? `${getNumberColor(drawNumbers[type][6]).bg} ${getNumberColor(drawNumbers[type][6]).border} text-white shadow-lg` : 'bg-stone-50 border-stone-200 text-stone-400 focus:border-stone-400'}
                              ${isDrawLocked[type] ? 'cursor-not-allowed opacity-90' : 'cursor-text'}
                            `}
                          />
                          {drawNumbers[type][6] !== '' && !isDrawLocked[type] && (
                            <button
                              onClick={() => {
                                const newDraw = { ...drawNumbers };
                                newDraw[type][6] = '';
                                setDrawNumbers(newDraw);
                              }}
                              className="absolute -top-1 -right-1 w-5 h-5 bg-stone-800 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                            </button>
                          )}
                        </div>
                        <span className={`text-sm font-black ${drawNumbers[type][6] ? 'text-emerald-600' : 'text-stone-200'}`}>
                          {getZodiacFromNumber(drawNumbers[type][6]) || '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : currentPage === 'batch' ? (
          /* Batch Import Page */
          <div className="flex-grow flex flex-col gap-6 overflow-hidden p-6 max-w-[1400px] mx-auto w-full">
            <header className="flex justify-between items-center shrink-0">
              <div className="flex items-center gap-6">
                <h1 className="text-2xl font-black text-stone-950 tracking-tighter uppercase">批量导入中心</h1>
                <div className="h-8 w-px bg-stone-200"></div>
                <div className="flex items-center gap-4">
                  <span className="text-[10px] font-black text-stone-400 uppercase tracking-widest bg-stone-100 px-3 py-1.5 rounded-lg border border-stone-200">
                    自动彩种识别已启用
                  </span>
                  <div className="flex items-center gap-4 px-4 py-2 bg-stone-50 rounded-xl border border-stone-200">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black text-stone-400 tracking-widest uppercase">导入总注额</span>
                      <span className="text-sm font-black text-stone-900 font-mono">¥{batchTotals.totalBet.toLocaleString()}</span>
                    </div>
                    <div className="w-px h-6 bg-stone-200"></div>
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black text-emerald-600 tracking-widest uppercase">测算总中奖</span>
                      <span className={`text-sm font-black font-mono ${batchTotals.totalWin > 0 ? 'text-rose-600' : 'text-stone-400'}`}>
                        ¥{batchTotals.totalWin.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="file"
                  id="excel-upload"
                  className="hidden"
                  accept=".xlsx, .xls"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    
                    const reader = new FileReader();
                    reader.onload = (evt) => {
                      const bstr = evt.target?.result;
                      const wb = XLSX.read(bstr, { type: 'binary' });
                      const wsname = wb.SheetNames[0];
                      const ws = wb.Sheets[wsname];
                      const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];
                      
                      const newRows: BatchImportEntry[] = data
                        .filter(row => row[0]) // Only rows with content in first column
                        .map(row => ({
                          id: Math.random().toString(36).substr(2, 9),
                          content: String(row[0])
                        }));
                      
                      setBatchRows(newRows);
                    };
                    reader.readAsBinaryString(file);
                    // Reset input
                    e.target.value = '';
                  }}
                />
                <label 
                  htmlFor="excel-upload"
                  className="px-6 py-2.5 bg-stone-800 text-white rounded-xl shadow-lg hover:bg-stone-950 hover:-translate-y-0.5 active:translate-y-0 transition-all font-black text-xs cursor-pointer flex items-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  上传 EXCEL
                </label>

                <button
                  disabled={batchRows.length === 0}
                  onClick={() => {
                    if (window.confirm('确定要清空当前所有待导入行吗？')) {
                      setBatchRows([]);
                    }
                  }}
                  className={`px-4 py-2.5 rounded-xl transition-all font-black text-xs border-2 ${batchRows.length === 0 ? 'border-stone-100 text-stone-300 cursor-not-allowed' : 'border-stone-200 text-stone-400 hover:border-red-200 hover:text-red-500 active:scale-95'}`}
                >
                  清空列表
                </button>

                <div className="h-8 w-px bg-stone-200 mx-2"></div>

                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-end">
                    <span className="text-[10px] text-stone-400 uppercase tracking-widest">目标篮子</span>
                    <select
                      value={selectedBasketId}
                      onChange={(e) => setSelectedBasketId(e.target.value)}
                      className="bg-stone-100 border-none text-xs font-black p-1 rounded rounded-lg focus:ring-0 cursor-pointer"
                    >
                      {baskets.map(b => <option key={b} value={b}>{getBasketDisplayName(b)}</option>)}
                    </select>
                  </div>
                  <button
                    disabled={batchRows.length === 0}
                    onClick={() => {
                      const validRows: { row: BatchImportEntry; result: any }[] = [];
                      const invalidIndices: number[] = [];

                      batchRows.forEach((row, idx) => {
                        const result = cachedParseMultiLotteryInput(row.content, textReplacements);
                        const hasErrors = result.segments.some(s => s.parsed.errors.length > 0) || (row.content.trim().length > 0 && result.segments.length === 0);
                        const hasBets = result.segments.some(s => s.parsed.items.length > 0);
                        const hasLottery = result.segments.some(s => !!s.lotteryType);
                        
                        if (hasBets && !hasErrors && hasLottery) {
                          validRows.push({ row, result });
                        } else {
                          invalidIndices.push(idx);
                        }
                      });

                      if (invalidIndices.length > 0) {
                        const firstIdx = invalidIndices[0];
                        const el = document.getElementById(`batch-row-${firstIdx}`);
                        if (el) {
                          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          el.classList.add('ring-4', 'ring-rose-500/50');
                          setTimeout(() => el.classList.remove('ring-4', 'ring-rose-500/50'), 3000);
                        }
                        alert(`检测到 ${invalidIndices.length} 行存在问题（未正确识别彩种或存在解析错误），系统已自动为您定位到第 ${firstIdx + 1} 行。请修正后再试。`);
                        return;
                      }

                      if (validRows.length === 0) {
                        alert('没有可录入的有效注单');
                        return;
                      }

                      const newConfirmedBets: ConfirmedBet[] = [];
                      validRows.forEach(({ row, result }) => {
                        // Keep all segments from one row together as a single ConfirmedBet
                        const allItems = result.segments.flatMap((seg: any) => {
                          const lType = seg.lotteryType || '';
                          return (seg.parsed.items || []).map((item: any) => {
                            // Map parser field names (...Bets) to storage field names (...Deltas) used by calculators
                            return {
                              ...item,
                              id: Math.random().toString(36).substr(2, 9),
                              lotteryType: lType,
                              timestamp: Date.now(),
                              // Correct the field mapping mismatch
                              multiZodiacDeltas: [...(item.multiZodiacBets || [])],
                              sixZodiacDeltas: [...(item.sixZodiacBets || [])],
                              fiveZodiacDeltas: [...(item.fiveZodiacBets || [])],
                              fourZodiacDeltas: [...(item.fourZodiacBets || [])],
                              multiTailDeltas: [...(item.multiTailBets || [])],
                              notInDeltas: [...(item.notInBets || [])],
                              combinationWinDeltas: [...(item.combinationWinBets || [])],
                            };
                          });
                        });

                        if (allItems.length > 0) {
                          const uniqueLotteryTypes = Array.from(new Set(allItems.map(i => i.lotteryType))).filter(Boolean);
                          const combinedLotteryType = uniqueLotteryTypes.join(' ');
                          
                          newConfirmedBets.push({
                            id: Math.random().toString(36).substr(2, 9),
                            // Prefix each line with its lottery type to ensure renderHighlightedText works correctly in the table
                            content: allItems.map(i => `【${i.lotteryType}】${i.text}`).join('\n'),
                            total: allItems.reduce((s, i) => s + i.total, 0),
                            timestamp: Date.now(),
                            lotteryType: combinedLotteryType,
                            basketId: selectedBasketId,
                            items: allItems
                          });
                        }
                      });

                      const executeImport = async () => {
                        if (user && user.role !== 'admin') {
                          try {
                            await deductPoints('import');
                          } catch (err: any) {
                            alert(err.message || '扣减积分失败，导入已拦截。');
                            return;
                          }
                        }

                        setConfirmedBets(prev => [...prev, ...newConfirmedBets]);
                        alert(`已成功下单 ${newConfirmedBets.length} 笔注单`);
                      };

                      executeImport();
                    }}
                    className={`px-8 py-2.5 rounded-xl transition-all font-black text-xs shadow-lg flex items-center gap-2 ${batchRows.length === 0 ? 'bg-stone-200 text-stone-400 cursor-not-allowed' : 'bg-emerald-600 text-white hover:bg-emerald-700 hover:-translate-y-0.5 active:translate-y-0'}`}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                    一键确认下单 ({batchRows.filter(row => {
                        const result = cachedParseMultiLotteryInput(row.content, textReplacements);
                        const hasErrors = result.segments.some(s => s.parsed.errors.length > 0) || (row.content.trim().length > 0 && result.segments.length === 0);
                        const hasBets = result.segments.some(s => s.parsed.items.length > 0);
                        const hasLottery = result.segments.some(s => !!s.lotteryType);
                        return hasBets && !hasErrors && hasLottery;
                      }).length})
                  </button>
                </div>
              </div>
            </header>

            <main id="batch-scroller" onScroll={handleScrollSave('batch-scroller')} className="flex-grow flex flex-col gap-3 overflow-y-auto pr-2">
              {batchRows.length === 0 ? (
                <div className="flex-grow flex flex-col items-center justify-center gap-4 text-stone-300">
                  <div className="w-20 h-20 rounded-full bg-stone-100 flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  </div>
                  <p className="text-sm font-bold uppercase tracking-widest">请上传 Excel 文件开始批量导入</p>
                </div>
              ) : (
                <div className="flex flex-col gap-4 p-2">
                  {batchRows.map((row, idx) => (
                    <div key={row.id} id={`batch-row-${idx}`}>
                      <BatchImportRow
                        row={row}
                        idx={idx}
                        defaultLottery={batchDefaultLotteryType}
                        drawNumbers={drawNumbers}
                        specialMultipliers={specialMultipliers}
                        textReplacements={textReplacements}
                        renderHighlight={renderHighlightedInput}
                        renderBetText={renderHighlightedText}
                        onUpdate={handleBatchRowUpdate}
                        onInsert={handleBatchRowInsert}
                        onDelete={handleBatchRowDelete}
                      />
                    </div>
                  ))}
                </div>
              )}
            </main>
          </div>
        ) : currentPage === 'wechat' ? (
          /* WeChat Import Page */
          <div className="flex-grow flex flex-col gap-6 overflow-hidden p-6 max-w-[1400px] mx-auto w-full">
            <header className="flex justify-between items-center shrink-0">
              <div className="flex items-center gap-6">
                <h1 className="text-2xl font-black text-stone-950 tracking-tighter uppercase">微信消息导入</h1>
                <div className="h-8 w-px bg-stone-200"></div>
                <div className="flex items-center gap-4">
                  <span className="text-[10px] font-black text-stone-400 uppercase tracking-widest bg-stone-100 px-3 py-1.5 rounded-lg border border-stone-200">
                    自动消息切割已启用
                  </span>
                  <div className="flex items-center gap-4 px-4 py-2 bg-stone-50 rounded-xl border border-stone-200">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black text-stone-400 tracking-widest uppercase">导入总注额</span>
                      <span className="text-sm font-black text-stone-900 font-mono">¥{wechatTotals.totalBet.toLocaleString()}</span>
                    </div>
                    <div className="w-px h-6 bg-stone-200"></div>
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black text-emerald-600 tracking-widest uppercase">测算总中奖</span>
                      <span className={`text-sm font-black font-mono ${wechatTotals.totalWin > 0 ? 'text-rose-600' : 'text-stone-400'}`}>
                        ¥{wechatTotals.totalWin.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {/* 🔴 新增：未识别彩种默认识别为新澳的滑动开关 */}
                <button
                  onClick={() => setUseDefaultLotteryType(v => !v)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all ${useDefaultLotteryType ? 'bg-orange-50 border-orange-300' : 'bg-stone-50 border-stone-200 hover:border-stone-300'}`}
                >
                  {/* Toggle track */}
                  <div className={`relative w-8 h-4 rounded-full transition-colors duration-200 ${useDefaultLotteryType ? 'bg-orange-400' : 'bg-stone-300'}`}>
                    <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full shadow-sm transition-transform duration-200 ${useDefaultLotteryType ? 'translate-x-4' : 'translate-x-0.5'}`} />
                  </div>
                  <span className={`text-xs font-black ${useDefaultLotteryType ? 'text-orange-700' : 'text-stone-500'}`}>未识别默认新澳</span>
                </button>

                <button
                  onClick={async () => {
                    try {
                      const text = await navigator.clipboard.readText();
                      if (!text.trim()) { alert('剪贴板内容为空'); return; }
                      const parsed = parseWeChatClipboard(text);
                      if (parsed.length === 0) {
                        // 未检测到微信消息格式，整体作为一条追加
                        setWechatRows((prev) => [...prev, { id: Math.random().toString(36).substr(2, 9), content: text }]);
                        alert('未检测到微信时间戳格式，已将内容整体放入一行。');
                      } else {
                        setWechatRows((prev) => [...prev, ...parsed]);
                      }
                    } catch {
                      alert('无法读取剪贴板，请检查浏览器权限，或使用 Ctrl+V 在下方文本框中粘贴。');
                    }
                  }}
                  className="px-6 py-2.5 bg-emerald-600 text-white rounded-xl shadow-lg hover:bg-emerald-700 hover:-translate-y-0.5 active:translate-y-0 transition-all font-black text-xs cursor-pointer flex items-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>
                  粘贴微信消息
                </button>

                <button
                  disabled={wechatRows.length === 0}
                  onClick={() => {
                    if (window.confirm('确定要清空当前所有导入行吗？')) {
                      setWechatRows([]);
                    }
                  }}
                  className={`px-4 py-2.5 rounded-xl transition-all font-black text-xs border-2 ${wechatRows.length === 0 ? 'border-stone-100 text-stone-300 cursor-not-allowed' : 'border-stone-200 text-stone-400 hover:border-red-200 hover:text-red-500 active:scale-95'}`}
                >
                  清空列表
                </button>

                <div className="h-8 w-px bg-stone-200 mx-2"></div>

                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-end">
                    <span className="text-[10px] text-stone-400 uppercase tracking-widest">目标篮子</span>
                    <select
                      value={selectedBasketId}
                      onChange={(e) => setSelectedBasketId(e.target.value)}
                      className="bg-stone-100 border-none text-xs font-black p-1 rounded rounded-lg focus:ring-0 cursor-pointer"
                    >
                      {baskets.map(b => <option key={b} value={b}>{getBasketDisplayName(b)}</option>)}
                    </select>
                  </div>
                  <button
                    disabled={wechatRows.length === 0}
                    onClick={() => {
                      const validRows: { row: WechatImportEntry; result: any }[] = [];
                      const invalidIndices: number[] = [];

                      wechatRows.forEach((row, idx) => {
                        const result = cachedParseMultiLotteryInput(row.content, textReplacements);
                        const hasErrors = result.segments.some((s: any) => s.parsed.errors.length > 0) || (row.content.trim().length > 0 && result.segments.length === 0);
                        const hasBets = result.segments.some((s: any) => s.parsed.items.length > 0);
                        const hasLottery = result.segments.some((s: any) => !!s.lotteryType);
                        // 🔴 开关开启时，未识别彩种的行也算有效（将使用默认新澳）
                        const isLotteryValid = hasLottery || useDefaultLotteryType;

                        if (hasBets && !hasErrors && isLotteryValid) {
                          validRows.push({ row, result });
                        } else {
                          invalidIndices.push(idx);
                        }
                      });

                      if (invalidIndices.length > 0) {
                        const firstIdx = invalidIndices[0];
                        const el = document.getElementById(`wechat-row-${firstIdx}`);
                        if (el) {
                          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          el.classList.add('ring-4', 'ring-rose-500/50');
                          setTimeout(() => el.classList.remove('ring-4', 'ring-rose-500/50'), 3000);
                        }
                        alert(`检测到 ${invalidIndices.length} 行存在问题（未正确识别彩种或存在解析错误），系统已自动为您定位到第 ${firstIdx + 1} 行。请修正后再试。`);
                        return;
                      }

                      if (validRows.length === 0) {
                        alert('没有可录入的有效注单');
                        return;
                      }

                      const newConfirmedBets: ConfirmedBet[] = [];
                      validRows.forEach(({ row, result }) => {
                        const allItems = result.segments.flatMap((seg: any) => {
                          // 🔴 开关开启时，无彩种的 segment 使用默认新澳
                          const lType = seg.lotteryType || (useDefaultLotteryType ? '新澳' : '');
                          return (seg.parsed.items || []).map((item: any) => ({
                            ...item,
                            id: Math.random().toString(36).substr(2, 9),
                            lotteryType: lType,
                            timestamp: Date.now(),
                            multiZodiacDeltas: [...(item.multiZodiacBets || [])],
                            sixZodiacDeltas: [...(item.sixZodiacBets || [])],
                            fiveZodiacDeltas: [...(item.fiveZodiacBets || [])],
                            fourZodiacDeltas: [...(item.fourZodiacBets || [])],
                            multiTailDeltas: [...(item.multiTailBets || [])],
                            notInDeltas: [...(item.notInBets || [])],
                            combinationWinDeltas: [...(item.combinationWinBets || [])],
                          }));
                        });

                        if (allItems.length > 0) {
                          const uniqueLotteryTypes = Array.from(new Set(allItems.map((i: any) => i.lotteryType))).filter(Boolean);
                          newConfirmedBets.push({
                            id: Math.random().toString(36).substr(2, 9),
                            content: allItems.map((i: any) => `【${i.lotteryType}】${i.text}`).join('\n'),
                            total: allItems.reduce((s: number, i: any) => s + i.total, 0),
                            timestamp: Date.now(),
                            lotteryType: (uniqueLotteryTypes as string[]).join(' '),
                            basketId: selectedBasketId,
                            items: allItems
                          });
                        }
                      });

                      const executeImport = async () => {
                        if (user && user.role !== 'admin') {
                          try {
                            await deductPoints('import');
                          } catch (err: any) {
                            alert(err.message || '扣减积分失败，导入已拦截。');
                            return;
                          }
                        }
                        setConfirmedBets(prev => [...prev, ...newConfirmedBets]);
                        alert(`已成功下单 ${newConfirmedBets.length} 笔注单`);
                      };
                      executeImport();
                    }}
                    className={`px-8 py-2.5 rounded-xl transition-all font-black text-xs shadow-lg flex items-center gap-2 ${wechatRows.length === 0 ? 'bg-stone-200 text-stone-400 cursor-not-allowed' : 'bg-emerald-600 text-white hover:bg-emerald-700 hover:-translate-y-0.5 active:translate-y-0'}`}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                    一键确认下单 ({wechatRows.filter(row => {
                      const result = cachedParseMultiLotteryInput(row.content, textReplacements);
                      const hasErrors = result.segments.some((s: any) => s.parsed.errors.length > 0) || (row.content.trim().length > 0 && result.segments.length === 0);
                      const hasBets = result.segments.some((s: any) => s.parsed.items.length > 0);
                      const hasLottery = result.segments.some((s: any) => !!s.lotteryType);
                      return hasBets && !hasErrors && hasLottery;
                    }).length})
                  </button>
                </div>
              </div>
            </header>

            <main id="wechat-scroller" onScroll={handleScrollSave('wechat-scroller')} className="flex-grow flex flex-col gap-3 overflow-y-auto pr-2">
              {wechatRows.length === 0 ? (
                <div className="flex-grow flex flex-col items-center justify-center gap-4 text-stone-300">
                  <div className="w-20 h-20 rounded-full bg-stone-100 flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                  </div>
                  <p className="text-sm font-bold uppercase tracking-widest">点击「粘贴微信消息」按钮开始导入</p>
                  <p className="text-xs text-stone-300">系统将自动识别每条消息边界并独立切割</p>
                </div>
              ) : (
                <div className="flex flex-col gap-4 p-2">
                  {wechatRows.map((row, idx) => (
                    <div key={row.id} id={`wechat-row-${idx}`} className="flex flex-col gap-1">
                      {/* 发件人 + 时间标签 */}
                      {(row.sender || row.datetime) && (
                        <div className="flex items-center gap-2 px-1">
                          {row.sender && (
                            <span className="text-[10px] font-black text-stone-500 bg-stone-100 px-2 py-0.5 rounded-md border border-stone-200">
                              {row.sender}
                            </span>
                          )}
                          {row.datetime && (
                            <span className="text-[10px] text-stone-400 font-mono">
                              {row.datetime}
                            </span>
                          )}
                        </div>
                      )}
                      <BatchImportRow
                        row={row}
                        idx={idx}
                        defaultLottery={''}
                        drawNumbers={drawNumbers}
                        specialMultipliers={specialMultipliers}
                        textReplacements={textReplacements}
                        renderHighlight={renderHighlightedInput}
                        renderBetText={renderHighlightedText}
                        onUpdate={handleWechatRowUpdate}
                        onInsert={handleWechatRowInsert}
                        onDelete={handleWechatRowDelete}
                        useDefaultLotteryType={useDefaultLotteryType}
                      />
                    </div>
                  ))}
                </div>
              )}
            </main>
          </div>
        ) : currentPage === 'admin' ? (
          <div className="flex-grow flex flex-col gap-6 overflow-hidden max-w-[1400px] mx-auto w-full p-6">
            <AdminPanel />
          </div>
        ) : (
          /* Betting Confirmation Page (注单页) */
          <div className="flex-grow flex flex-col gap-6 overflow-hidden max-w-[1400px] mx-auto w-full p-6">
            <div className="flex items-center gap-3 shrink-0">
              <h1 className="text-2xl font-black text-stone-950 tracking-tighter uppercase shrink-0">注单管理中心</h1>
              <div
                ref={dragScrollConfirm.ref}
                className="flex-1 min-w-0 overflow-x-auto scrollbar-hide cursor-grab select-none"
                onWheel={(e) => {
                  if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                    e.preventDefault();
                    e.currentTarget.scrollLeft += e.deltaY;
                  }
                }}
                onMouseDown={dragScrollConfirm.onMouseDown}
                onMouseMove={dragScrollConfirm.onMouseMove}
                onMouseUp={dragScrollConfirm.onMouseUp}
                onMouseLeave={dragScrollConfirm.onMouseLeave}
              >
                <div className="flex bg-stone-100 p-1 rounded-xl w-max">
                  {baskets.map(b => {
                    const isEditing = editingBasketId === b;
                    const displayName = getBasketDisplayName(b);
                    return isEditing ? (
                      <input
                        key={b}
                        autoFocus
                        type="text"
                        value={editingBasketName}
                        onClick={(e) => e.stopPropagation()}
                        onBlur={() => handleRenameBasket(b, editingBasketName)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleRenameBasket(b, editingBasketName);
                          } else if (e.key === 'Escape') {
                            setEditingBasketId(null);
                          }
                        }}
                        onChange={(e) => setEditingBasketName(e.target.value)}
                        className="px-2 py-0.5 w-20 bg-white border border-stone-300 rounded text-xs font-bold text-stone-950 focus:outline-none"
                        maxLength={12}
                      />
                    ) : (
                      <button
                        key={b}
                        onClick={() => setSelectedBasketId(b)}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          setEditingBasketId(b);
                          setEditingBasketName(basketPresets[b]?.name || '');
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${selectedBasketId === b ? 'bg-white text-stone-950 shadow-sm' : 'text-stone-400 hover:text-stone-600'}`}
                        title="双击可重命名"
                      >
                        {displayName}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="flex flex-col items-end">
                  <span className="text-[10px] text-stone-400 uppercase tracking-widest">{getBasketDisplayName(selectedBasketId)} 总金额</span>
                  <span className="text-lg font-bold text-emerald-600">
                    ¥ {todayBets.reduce((sum, o) => sum + o.total, 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-[10px] text-stone-400 uppercase tracking-widest">当日中奖</span>
                  <span className={`text-lg font-bold ${todayTotalWin > 0 ? 'text-rose-600' : 'text-stone-400'}`}>
                    ¥ {todayTotalWin.toLocaleString()}
                  </span>
                </div>
                <div className="flex flex-col items-end border-l border-stone-200 pl-3">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-stone-400 uppercase tracking-widest">抽水比例</span>
                    {isEditingCommission ? (
                      <input
                        autoFocus
                        type="text"
                        value={editingCommissionValue}
                        onBlur={() => {
                          const val = parseFloat(editingCommissionValue);
                          if (!isNaN(val) && val >= 0 && val <= 100) {
                            const roundedVal = Math.round(val * 10) / 10;
                            handleUpdateCommissionRate(roundedVal);
                          }
                          setIsEditingCommission(false);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const val = parseFloat(editingCommissionValue);
                            if (!isNaN(val) && val >= 0 && val <= 100) {
                              const roundedVal = Math.round(val * 10) / 10;
                              handleUpdateCommissionRate(roundedVal);
                            }
                            setIsEditingCommission(false);
                          } else if (e.key === 'Escape') {
                            setIsEditingCommission(false);
                          }
                        }}
                        onChange={(e) => {
                          setEditingCommissionValue(e.target.value);
                        }}
                        className="w-12 h-5 bg-white border border-stone-200 rounded text-[10px] font-black text-center outline-none focus:border-stone-400"
                      />
                    ) : (
                      <div
                        onClick={(e) => {
                          if (e.detail === 1) {
                            handleUpdateCommissionRate(commissionRate === 4 ? 5 : 4);
                          }
                        }}
                        onDoubleClick={() => {
                          setIsEditingCommission(true);
                          setEditingCommissionValue(commissionRate.toString());
                        }}
                        className="px-1.5 py-0.5 rounded bg-stone-100 text-[10px] font-black text-stone-600 hover:bg-stone-200 transition-colors shadow-sm cursor-pointer select-none"
                        title="单击切换4%/5%，双击编辑"
                      >
                        {commissionRate}%
                      </div>
                    )}
                  </div>
                  <span className="text-xl font-bold text-amber-600">
                    ¥ {(todayBets.reduce((sum, o) => sum + o.total, 0) * (commissionRate / 100)).toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                  </span>
                </div>
                <button
                  onClick={() => setIsAddingManual(true)}
                  className="px-6 py-2.5 bg-stone-100 text-stone-600 rounded-xl border border-stone-200 hover:bg-stone-200 transition-all font-bold text-sm flex items-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
                  添加内容
                </button>
                <button
                  onClick={() => {
                    const customName = getBasketDisplayName(selectedBasketId);
                    const filename = `${sanitizeFilename(customName)}_${todayBeijing}.xlsx`;
                    handleExportExcel(todayBets, filename);
                  }}
                  className="px-6 py-2.5 bg-emerald-600 text-white rounded-xl shadow-md hover:bg-emerald-700 transition-all font-bold text-sm flex items-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                  生成Excel
                </button>
              </div>
            </div>

            <div 
              id="confirm-scroller"
              onScroll={handleScrollSave('confirm-scroller')}
              ref={confirmScrollRef}
              className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-y-auto flex-grow"
            >
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-white z-10">
                  <tr className="bg-stone-50 border-b border-stone-200">
                    <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest w-20">序号</th>
                    <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest w-24">彩种</th>
                    <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest">注单内容</th>
                    <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest w-32">下注金额</th>
                    <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest w-32">中奖类型</th>
                    <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest w-32">中奖金额</th>
                    <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest w-32 text-center">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {todayBets.length === 0 && !isAddingManual && pastBets.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-stone-400 italic">暂无已确认注单</td>
                    </tr>
                  )}
                  {isAddingManual && (
                    <tr className="bg-stone-50/50">
                      <td className="px-6 py-4 text-sm font-mono text-stone-400 italic">
                        {confirmedBets.length + 1}
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs font-bold text-stone-500 bg-stone-100 px-2 py-1 rounded">{selectedLotteryType}</span>
                      </td>
                      <td className="px-6 py-4">
                        <textarea
                          placeholder="输入注单内容..."
                          value={manualContent}
                          onChange={(e) => setManualContent(e.target.value)}
                          className="w-full p-2 bg-white border border-stone-200 rounded-lg text-sm focus:ring-2 focus:ring-stone-200 outline-none resize-none h-20"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <input
                          type="number"
                          placeholder="金额"
                          value={manualTotal}
                          onChange={(e) => setManualTotal(e.target.value === '' ? '' : Number(e.target.value))}
                          className="w-full p-2 bg-white border border-stone-200 rounded-lg text-sm focus:ring-2 focus:ring-stone-200 outline-none"
                        />
                      </td>
                      <td className="px-6 py-4"></td>
                      <td className="px-6 py-4"></td>
                      <td className="px-6 py-4 text-center space-y-2">
                        <button 
                          onClick={handleAddManualBet}
                          className="w-full px-3 py-1.5 bg-emerald-500 text-white rounded-lg text-xs font-bold hover:bg-emerald-600 transition-colors"
                        >
                          确认添加
                        </button>
                        <button 
                          onClick={() => {
                            setIsAddingManual(false);
                            setManualContent('');
                            setManualTotal('');
                          }}
                          className="w-full px-3 py-1.5 bg-stone-200 text-stone-600 rounded-lg text-xs font-bold hover:bg-stone-300 transition-colors"
                        >
                          取消
                        </button>
                      </td>
                    </tr>
                  )}
                  
                  {/* Today's Bets Section */}
                  {todayBets.length > 0 && (
                    <tr 
                      className="bg-stone-100/50 cursor-pointer hover:bg-stone-100 transition-colors"
                      onClick={() => setIsTodayExpanded(!isTodayExpanded)}
                    >
                      <td colSpan={7} className="px-6 py-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-xs font-bold text-stone-950 uppercase tracking-widest">
                            <svg 
                              xmlns="http://www.w3.org/2000/svg" 
                              width="14" height="14" 
                              viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                              className={`transition-transform duration-200 ${isTodayExpanded ? 'rotate-180' : ''}`}
                            >
                              <polyline points="6 9 12 15 18 9"/>
                            </svg>
                            今日订单 ({todayBets.length})
                          </div>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteOrdersByDate(todayBeijing);
                            }}
                            className="text-stone-300 hover:text-red-500 transition-colors p-1"
                            title="删除今日所有订单"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                  
                  {isTodayExpanded && todayBets.map((order, idx) => {
                    const originalIdx = confirmedBets.indexOf(order);
                    const isEditing = editingIndex === originalIdx;

                    return (
                      <tr key={originalIdx} className="hover:bg-stone-50 transition-colors">
                        <td className="px-6 py-4 text-sm font-mono text-stone-400">{idx + 1}</td>
                          <td className="px-6 py-4">
                            {isEditing ? (
                              <select
                                value={editingLotteryType}
                                onChange={(e) => setEditingLotteryType(e.target.value)}
                                className="w-full p-1 bg-white border border-stone-200 rounded text-[10px] font-bold text-stone-600 focus:ring-1 focus:ring-stone-200 outline-none"
                              >
                                {lotteryTypes.map(type => (
                                  <option key={type} value={type}>{type}</option>
                                ))}
                              </select>
                            ) : (
                              <span className="text-xs font-bold text-stone-500 bg-stone-100 px-2 py-1 rounded">{order.lotteryType}</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-sm text-stone-700 whitespace-pre-wrap">
                            {isEditing ? (
                              <textarea
                                value={editingContent}
                                onChange={(e) => setEditingContent(e.target.value)}
                                className="w-full p-2 bg-white border border-stone-200 rounded-lg text-sm focus:ring-2 focus:ring-stone-200 outline-none resize-none h-24"
                              />
                            ) : (
                              renderHighlightedText(order.content, order.lotteryType)
                            )}
                          </td>
                          <td className="px-6 py-4 text-sm font-bold text-stone-950">
                            {isEditing ? (
                              <input
                                type="number"
                                value={editingTotal}
                                onChange={(e) => setEditingTotal(e.target.value === '' ? '' : Number(e.target.value))}
                                className="w-full p-2 bg-white border border-stone-200 rounded-lg text-sm focus:ring-2 focus:ring-stone-200 outline-none"
                              />
                            ) : (
                              `¥ ${order.total.toLocaleString()}`
                            )}
                          </td>
                          <td className="px-6 py-4 text-xs font-bold text-stone-500 whitespace-pre-wrap">
                            {isEditing ? (
                              <textarea
                                placeholder="中奖类型"
                                value={editingWinType}
                                onChange={(e) => setEditingWinType(e.target.value)}
                                className="w-full p-2 bg-white border border-stone-200 rounded-lg text-xs focus:ring-2 focus:ring-stone-200 outline-none resize-none h-16"
                              />
                            ) : (
                              order.manualWinType !== undefined ? order.manualWinType : (() => {
                                const winDetailsMap = (order.items || []).reduce((acc, item) => {
                                  const details = getWinningDetails(item.numberDeltas, item.flatNumberDeltas || {}, item.zodiacDeltas, item.teXiaoDeltas || {}, item.tailDeltas, item.multiZodiacDeltas, item.sixZodiacDeltas, item.fiveZodiacDeltas, item.fourZodiacDeltas, item.multiTailDeltas, item.notInDeltas, item.combinationWinDeltas || [], item.specialAttributeDeltas || {}, drawNumbers[item.lotteryType], item.position);
                                  Object.entries(details).forEach(([type, amt]) => {
                                    acc[type] = (acc[type] || 0) + amt;
                                  });
                                  return acc;
                                }, {} as Record<string, number>);
                                return Object.entries(winDetailsMap).map(([type, sum]) => `${type}${sum}`).join('\n');
                              })()
                            )}
                          </td>
                          <td className="px-6 py-4 text-sm font-black text-red-600">
                            {isEditing ? (
                              <input
                                type="number"
                                placeholder="中奖金额"
                                value={editingWinAmount}
                                onChange={(e) => setEditingWinAmount(e.target.value === '' ? '' : Number(e.target.value))}
                                className="w-full p-2 bg-white border border-stone-200 rounded-lg text-sm focus:ring-2 focus:ring-stone-200 outline-none"
                              />
                            ) : (
                              order.manualWinAmount !== undefined ? (order.manualWinAmount > 0 ? `¥ ${order.manualWinAmount.toLocaleString()}` : '') : (() => {
                                const totalWin = (order.items || []).reduce((sum, item) => {
                                  const win = calculateWinAmount(item.numberDeltas, item.flatNumberDeltas || {}, item.zodiacDeltas, item.teXiaoDeltas || {}, item.tailDeltas, item.multiZodiacDeltas, item.sixZodiacDeltas, item.fiveZodiacDeltas, item.fourZodiacDeltas, item.multiTailDeltas, item.notInDeltas, item.combinationWinDeltas || [], item.specialAttributeDeltas || {}, drawNumbers[item.lotteryType], item.lotteryType, specialMultipliers, item.position);
                                  return sum + (win || 0);
                                }, 0);
                                return totalWin > 0 ? `¥ ${totalWin.toLocaleString()}` : '';
                              })()
                            )}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <div className="flex flex-col gap-2 items-center">
                              {isEditing ? (
                                <>
                                  <button 
                                    onClick={() => {
                                      const newBets = [...confirmedBets];
                                      // 重新解析内容以确保数据一致性
                                      const { segments } = parseMultiLotteryInput(editingContent, textReplacements);
                                      const updatedItems: BetOrder[] = [];
                                      
                                      segments.forEach(seg => {
                                        const p = seg.parsed;
                                        const lType = seg.lotteryType || editingLotteryType;
                                        p.items.forEach(item => {
                                          updatedItems.push({
                                            id: Math.random().toString(36).substr(2, 9),
                                            text: item.text,
                                            numberDeltas: item.numberDeltas,
                                            flatNumberDeltas: item.flatNumberDeltas,
                                            zodiacDeltas: item.zodiacDeltas,
                                            teXiaoDeltas: item.teXiaoDeltas,
                                            tailDeltas: item.tailDeltas,
                                            specialAttributeDeltas: item.specialAttributeDeltas,
                                            multiZodiacDeltas: [...item.multiZodiacBets],
                                            sixZodiacDeltas: [...item.sixZodiacBets],
                                            fiveZodiacDeltas: [...item.fiveZodiacBets],
                                            fourZodiacDeltas: [...item.fourZodiacBets],
                                            multiTailDeltas: [...item.multiTailBets],
                                            notInDeltas: [...item.notInBets],
                                            combinationWinDeltas: [...item.combinationWinBets],
                                            position: item.position, // 🔴 新增：传递正码定位位置
                                            total: item.total,
                                            lotteryType: lType,
                                            timestamp: newBets[originalIdx].timestamp
                                          });
                                        });
                                      });

                                      // 如果没有解析出任何内容，保留原有 items 但更新 lotteryType
                                      const finalItems = updatedItems.length > 0 ? updatedItems : (newBets[originalIdx].items || []).map(item => ({
                                        ...item,
                                        lotteryType: editingLotteryType
                                      }));

                                      const updatedBet = {
                                        ...newBets[originalIdx],
                                        content: editingContent,
                                        total: editingTotal === '' ? finalItems.reduce((sum, i) => sum + i.total, 0) : Number(editingTotal),
                                        lotteryType: editingLotteryType,
                                        items: finalItems,
                                        manualWinType: editingWinType !== '' ? editingWinType : undefined,
                                        manualWinAmount: editingWinAmount !== '' ? Number(editingWinAmount) : undefined
                                      };

                                      newBets[originalIdx] = updatedBet;
                                      setConfirmedBets(newBets);
                                      setEditingIndex(null);

                                      // 增量同步：立即将更新后的注单同步到服务器
                                      if (user && hasSyncedRef.current) {
                                        fetch('/api/sync/bet/update', {
                                          method: 'POST',
                                          headers: { 'Content-Type': 'application/json' },
                                          body: JSON.stringify({ bet: updatedBet })
                                        })
                                          .then(res => {
                                            if (!res.ok) console.error('Failed to sync bet update to server');
                                          })
                                          .catch(err => console.error('Sync update bet error:', err));
                                      }
                                    }}
                                    className="w-full px-3 py-1 bg-emerald-500 text-white rounded-lg text-[10px] font-bold hover:bg-emerald-600"
                                  >
                                    保存
                                  </button>
                                  <button 
                                    onClick={() => setEditingIndex(null)}
                                    className="w-full px-3 py-1 bg-stone-200 text-stone-600 rounded-lg text-[10px] font-bold hover:bg-stone-300"
                                  >
                                    取消
                                  </button>
                                </>
                              ) : (
                                <div className="flex items-center gap-2">
                                  <button 
                                    onClick={() => {
                                      setEditingIndex(originalIdx);
                                      setEditingContent(order.content);
                                      setEditingTotal(order.total);
                                      setEditingLotteryType(order.lotteryType);
                                      
                                      // Pre-fill Win Type
                                      if (order.manualWinType !== undefined) {
                                        setEditingWinType(order.manualWinType);
                                      } else {
                                        const winDetailsMap = (order.items || []).reduce((acc, item) => {
                                          const details = getWinningDetails(item.numberDeltas, item.flatNumberDeltas || {}, item.zodiacDeltas, item.teXiaoDeltas || {}, item.tailDeltas, item.multiZodiacDeltas, item.sixZodiacDeltas, item.fiveZodiacDeltas, item.fourZodiacDeltas, item.multiTailDeltas, item.notInDeltas, item.combinationWinDeltas || [], item.specialAttributeDeltas || {}, drawNumbers[item.lotteryType], item.position);
                                          Object.entries(details).forEach(([type, amt]) => {
                                            acc[type] = (acc[type] || 0) + amt;
                                          });
                                          return acc;
                                        }, {} as Record<string, number>);
                                        setEditingWinType(Object.entries(winDetailsMap).map(([type, sum]) => `${type}${sum}`).join('\n'));
                                      }

                                      // Pre-fill Win Amount
                                      if (order.manualWinAmount !== undefined) {
                                        setEditingWinAmount(order.manualWinAmount);
                                      } else {
                                        const winAmt = (order.items || []).reduce((sum, item) => {
                                          const win = calculateWinAmount(item.numberDeltas, item.flatNumberDeltas || {}, item.zodiacDeltas, item.teXiaoDeltas || {}, item.tailDeltas, item.multiZodiacDeltas, item.sixZodiacDeltas, item.fiveZodiacDeltas, item.fourZodiacDeltas, item.multiTailDeltas, item.notInDeltas, item.combinationWinDeltas || [], item.specialAttributeDeltas || {}, drawNumbers[item.lotteryType], item.lotteryType, specialMultipliers, item.position);
                                          return sum + (win || 0);
                                        }, 0);
                                        setEditingWinAmount(winAmt || '');
                                      }
                                    }}
                                    className="text-stone-400 hover:text-stone-600 transition-colors p-1"
                                    title="编辑注单"
                                  >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                                  </button>
                                  <button 
                                    onClick={() => deleteConfirmedBet(originalIdx)}
                                    className="text-red-400 hover:text-red-600 transition-colors p-1"
                                    title="删除注单"
                                  >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                  {/* Past Bets Section */}
                  {Object.entries(groupedPastBets).sort((a, b) => b[0].localeCompare(a[0])).map(([date, bets]) => {
                    const typedBets = bets as ConfirmedBet[];
                    return (
                      <React.Fragment key={date}>
                        <tr 
                          className="bg-stone-100/50 cursor-pointer hover:bg-stone-100 transition-colors"
                          onClick={() => toggleDateExpansion(date)}
                        >
                          <td colSpan={7} className="px-6 py-3">
                            <div className="flex items-center justify-between">
                              <div 
                                className="flex items-center gap-2 text-xs font-bold text-stone-400 uppercase tracking-widest cursor-pointer"
                                onClick={() => toggleDateExpansion(date)}
                              >
                                <svg 
                                  xmlns="http://www.w3.org/2000/svg" 
                                  width="14" height="14" 
                                  viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                                  className={`transition-transform duration-200 ${expandedDates[getExpandedKey(date)] ? 'rotate-180' : ''}`}
                                >
                                  <polyline points="6 9 12 15 18 9"/>
                                </svg>
                                往日订单 - {date} ({typedBets.length})
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const customName = getBasketDisplayName(selectedBasketId);
                                    const filename = `${sanitizeFilename(customName)}_${date}.xlsx`;
                                    handleExportExcel(typedBets, filename);
                                  }}
                                  className="text-stone-400 hover:text-emerald-600 transition-colors p-1 flex items-center gap-1 text-[10px] font-bold"
                                  title="生成该日Excel"
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                                  Excel
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deleteOrdersByDate(date);
                                  }}
                                  className="text-stone-300 hover:text-red-500 transition-colors p-1"
                                  title="删除该篮子中该日所有订单"
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                        {expandedDates[getExpandedKey(date)] && typedBets.map((order, idx) => {
                          const originalIdx = betIndexMap.get(order.id) ?? -1;
                          const isEditing = editingIndex === originalIdx;

                          return (
                            <tr key={originalIdx} className={`hover:bg-stone-50 transition-colors ${isEditing ? 'bg-white' : 'bg-stone-50/30 opacity-75'}`}>
                              <td className="px-6 py-4 text-sm font-mono text-stone-400">{typedBets.length - idx}</td>
                              <td className="px-6 py-4">
                                {isEditing ? (
                                  <select
                                    value={editingLotteryType}
                                    onChange={(e) => setEditingLotteryType(e.target.value)}
                                    className="w-full p-1 bg-white border border-stone-200 rounded text-[10px] font-bold text-stone-600 focus:ring-1 focus:ring-stone-200 outline-none"
                                  >
                                    {lotteryTypes.map(type => (
                                      <option key={type} value={type}>{type}</option>
                                    ))}
                                  </select>
                                ) : (
                                  <span className="text-xs font-bold text-stone-300 bg-stone-50 px-2 py-1 rounded">{order.lotteryType}</span>
                                )}
                              </td>
                              <td className="px-6 py-4 text-sm text-stone-500 whitespace-pre-wrap italic">
                                {isEditing ? (
                                  <textarea
                                    value={editingContent}
                                    onChange={(e) => setEditingContent(e.target.value)}
                                    className="w-full p-2 bg-white border border-stone-200 rounded-lg text-sm focus:ring-2 focus:ring-stone-200 outline-none resize-none h-24"
                                  />
                                ) : (
                                  renderHighlightedText(order.content, order.lotteryType)
                                )}
                              </td>
                              <td className="px-6 py-4 text-sm font-bold text-stone-400">
                                {isEditing ? (
                                  <input
                                    type="number"
                                    value={editingTotal}
                                    onChange={(e) => setEditingTotal(e.target.value === '' ? '' : Number(e.target.value))}
                                    className="w-full p-2 bg-white border border-stone-200 rounded-lg text-sm focus:ring-2 focus:ring-stone-200 outline-none"
                                  />
                                ) : (
                                  `¥ ${order.total.toLocaleString()}`
                                )}
                              </td>
                              <td className="px-6 py-4 text-xs font-bold text-stone-300 italic whitespace-pre-wrap">
                                {isEditing ? (
                                  <textarea
                                    placeholder="中奖类型"
                                    value={editingWinType}
                                    onChange={(e) => setEditingWinType(e.target.value)}
                                    className="w-full p-2 bg-white border border-stone-200 rounded-lg text-xs focus:ring-2 focus:ring-stone-200 outline-none resize-none h-16"
                                  />
                                ) : (
                                  order.isFrozen && order.frozenWinType !== undefined ? order.frozenWinType :
                                  order.manualWinType !== undefined ? order.manualWinType : (() => {
                                    const winDetailsMap = (order.items || []).reduce((acc, item) => {
                                      const details = getWinningDetails(item.numberDeltas, item.flatNumberDeltas || {}, item.zodiacDeltas, item.teXiaoDeltas || {}, item.tailDeltas, item.multiZodiacDeltas, item.sixZodiacDeltas, item.fiveZodiacDeltas, item.fourZodiacDeltas, item.multiTailDeltas, item.notInDeltas, item.combinationWinDeltas || [], item.specialAttributeDeltas || {}, drawNumbers[item.lotteryType], item.position);
                                      Object.entries(details).forEach(([type, amt]) => {
                                        acc[type] = (acc[type] || 0) + amt;
                                      });
                                      return acc;
                                    }, {} as Record<string, number>);
                                    return Object.entries(winDetailsMap).map(([type, sum]) => `${type}${sum}`).join('\n');
                                  })()
                                )}
                              </td>
                              <td className="px-6 py-4 text-sm font-black text-red-400">
                                {isEditing ? (
                                  <input
                                    type="number"
                                    placeholder="中奖金额"
                                    value={editingWinAmount}
                                    onChange={(e) => setEditingWinAmount(e.target.value === '' ? '' : Number(e.target.value))}
                                    className="w-full p-2 bg-white border border-stone-200 rounded-lg text-sm focus:ring-2 focus:ring-stone-200 outline-none"
                                  />
                                ) : (
                                  order.isFrozen && order.frozenWinAmount !== undefined ? (order.frozenWinAmount > 0 ? `¥ ${order.frozenWinAmount.toLocaleString()}` : '') :
                                  order.manualWinAmount !== undefined ? (order.manualWinAmount > 0 ? `¥ ${order.manualWinAmount.toLocaleString()}` : '') : (() => {
                                    const totalWin = (order.items || []).reduce((sum, item) => {
                                      const win = calculateWinAmount(item.numberDeltas, item.flatNumberDeltas || {}, item.zodiacDeltas, item.teXiaoDeltas || {}, item.tailDeltas, item.multiZodiacDeltas, item.sixZodiacDeltas, item.fiveZodiacDeltas, item.fourZodiacDeltas, item.multiTailDeltas, item.notInDeltas, item.combinationWinDeltas || [], item.specialAttributeDeltas || {}, drawNumbers[item.lotteryType], item.lotteryType, specialMultipliers, item.position);
                                      return sum + (win || 0);
                                    }, 0);
                                    return totalWin > 0 ? `¥ ${totalWin.toLocaleString()}` : '';
                                  })()
                                )}
                              </td>
                              <td className="px-6 py-4 text-center">
                                <div className="flex flex-col gap-2 items-center">
                                  {isEditing ? (
                                    <>
                                      <button 
                                        onClick={() => {
                                          const newBets = [...confirmedBets];
                                          // 重新解析内容以确保数据一致性
                                          const { segments } = parseMultiLotteryInput(editingContent, textReplacements);
                                          const updatedItems: BetOrder[] = [];
                                          
                                          segments.forEach(seg => {
                                            const p = seg.parsed;
                                            const lType = seg.lotteryType || editingLotteryType;
                                            p.items.forEach(item => {
                                              updatedItems.push({
                                                id: Math.random().toString(36).substr(2, 9),
                                                text: item.text,
                                                numberDeltas: item.numberDeltas,
                                                flatNumberDeltas: item.flatNumberDeltas,
                                                zodiacDeltas: item.zodiacDeltas,
                                                teXiaoDeltas: item.teXiaoDeltas,
                                                tailDeltas: item.tailDeltas,
                                                specialAttributeDeltas: item.specialAttributeDeltas,
                                                multiZodiacDeltas: [...item.multiZodiacBets],
                                                sixZodiacDeltas: [...item.sixZodiacBets],
                                                fiveZodiacDeltas: [...item.fiveZodiacBets],
                                                fourZodiacDeltas: [...item.fourZodiacBets],
                                                multiTailDeltas: [...item.multiTailBets],
                                                notInDeltas: [...item.notInBets],
                                                combinationWinDeltas: [...item.combinationWinBets],
                                                position: item.position, // 🔴 新增：传递正码定位位置
                                                total: item.total,
                                                lotteryType: lType,
                                                timestamp: newBets[originalIdx].timestamp
                                              });
                                            });
                                          });

                                          // 如果没有解析出任何内容，保留原有 items 但更新 lotteryType
                                          const finalItems = updatedItems.length > 0 ? updatedItems : (newBets[originalIdx].items || []).map(item => ({
                                            ...item,
                                            lotteryType: editingLotteryType
                                          }));

                                          const updatedBet = {
                                            ...newBets[originalIdx],
                                            content: editingContent,
                                            total: editingTotal === '' ? finalItems.reduce((sum, i) => sum + i.total, 0) : Number(editingTotal),
                                            lotteryType: editingLotteryType,
                                            items: finalItems,
                                            manualWinType: editingWinType !== '' ? editingWinType : undefined,
                                            manualWinAmount: editingWinAmount !== '' ? Number(editingWinAmount) : undefined,
                                            isFrozen: false,
                                            frozenWinAmount: undefined,
                                            frozenWinType: undefined
                                          };

                                          newBets[originalIdx] = updatedBet;
                                          setConfirmedBets(newBets);
                                          setEditingIndex(null);

                                          // 增量同步：立即将更新后的注单同步到服务器
                                          if (user && hasSyncedRef.current) {
                                            fetch('/api/sync/bet/update', {
                                              method: 'POST',
                                              headers: { 'Content-Type': 'application/json' },
                                              body: JSON.stringify({ bet: updatedBet })
                                            })
                                              .then(res => {
                                                if (!res.ok) console.error('Failed to sync bet update to server');
                                              })
                                              .catch(err => console.error('Sync update bet error:', err));
                                          }
                                        }}
                                        className="w-full px-3 py-1 bg-emerald-500 text-white rounded-lg text-[10px] font-bold hover:bg-emerald-600"
                                      >
                                        保存
                                      </button>
                                      <button 
                                        onClick={() => setEditingIndex(null)}
                                        className="w-full px-3 py-1 bg-stone-200 text-stone-600 rounded-lg text-[10px] font-bold hover:bg-stone-300"
                                      >
                                        取消
                                      </button>
                                    </>
                                  ) : (
                                    <div className="flex items-center gap-2">
                                      <button 
                                        onClick={() => {
                                          setEditingIndex(originalIdx);
                                          setEditingContent(order.content);
                                          setEditingTotal(order.total);
                                          setEditingLotteryType(order.lotteryType);
                                          
                                          // Pre-fill Win Type
                                          if (order.frozenWinType !== undefined) {
                                            setEditingWinType(order.frozenWinType);
                                          } else if (order.manualWinType !== undefined) {
                                            setEditingWinType(order.manualWinType);
                                          } else {
                                            const winDetailsMap = (order.items || []).reduce((acc, item) => {
                                              const details = getWinningDetails(item.numberDeltas, item.flatNumberDeltas || {}, item.zodiacDeltas, item.teXiaoDeltas || {}, item.tailDeltas, item.multiZodiacDeltas, item.sixZodiacDeltas, item.fiveZodiacDeltas, item.fourZodiacDeltas, item.multiTailDeltas, item.notInDeltas, item.combinationWinDeltas || [], item.specialAttributeDeltas || {}, drawNumbers[item.lotteryType], item.position);
                                              Object.entries(details).forEach(([type, amt]) => {
                                                acc[type] = (acc[type] || 0) + amt;
                                              });
                                              return acc;
                                            }, {} as Record<string, number>);
                                            setEditingWinType(Object.entries(winDetailsMap).map(([type, sum]) => `${type}${sum}`).join('\n'));
                                          }

                                          // Pre-fill Win Amount
                                          if (order.frozenWinAmount !== undefined) {
                                            setEditingWinAmount(order.frozenWinAmount);
                                          } else if (order.manualWinAmount !== undefined) {
                                            setEditingWinAmount(order.manualWinAmount);
                                          } else {
                                            const winAmt = (order.items || []).reduce((sum, item) => {
                                              const win = calculateWinAmount(item.numberDeltas, item.flatNumberDeltas || {}, item.zodiacDeltas, item.teXiaoDeltas || {}, item.tailDeltas, item.multiZodiacDeltas, item.sixZodiacDeltas, item.fiveZodiacDeltas, item.fourZodiacDeltas, item.multiTailDeltas, item.notInDeltas, item.combinationWinDeltas || [], item.specialAttributeDeltas || {}, drawNumbers[item.lotteryType], item.lotteryType, specialMultipliers, item.position);
                                              return sum + (win || 0);
                                            }, 0);
                                            setEditingWinAmount(winAmt || '');
                                          }
                                        }}
                                        className="text-stone-300 hover:text-stone-500 transition-colors p-1"
                                        title="编辑注单"
                                      >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                                      </button>
                                      <button 
                                        onClick={() => deleteConfirmedBet(originalIdx)}
                                        className="text-red-300 hover:text-red-500 transition-colors p-1"
                                        title="删除注单"
                                      >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Quick Phrase Panel */}
      {user && (
        <QuickPhrasePanel
          phrases={quickPhrases}
          onAdd={handleAddQuickPhrase}
          onDelete={handleDeleteQuickPhrase}
          onUpdate={handleUpdateQuickPhrase}
          onReorder={handleReorderQuickPhrases}
        />
      )}

      {/* Text Replacement Panel */}
      {isReplacementPanelOpen && (
        <TextReplacementPanel
          replacements={textReplacements}
          onAdd={handleAddTextReplacement}
          onUpdate={handleUpdateTextReplacement}
          onDelete={handleDeleteTextReplacement}
          onClose={() => setIsReplacementPanelOpen(false)}
        />
      )}

      {/* Draw Fetch Preview Modal */}
      {drawFetchPreview && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setDrawFetchPreview(null)}>
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[480px] max-w-[90vw] flex flex-col gap-4" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-stone-950">
                  {drawFetchPreview.type} · 第 {drawFetchPreview.issueName} 期
                </h3>
                <span className="text-xs text-stone-400">{drawFetchPreview.date}</span>
              </div>
              {drawFetchPreview.isYesterday && (
                <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
                  <span className="text-amber-500 text-xs">⚠</span>
                  <span className="text-xs text-amber-700 font-medium">今日暂无开奖，以下为最近一期记录</span>
                </div>
              )}
            </div>

            {/* Numbers */}
            <div className="flex items-center gap-3">
              <div className="flex gap-2 flex-1">
                {drawFetchPreview.numbers.slice(0, 6).map((num, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-1">
                    <div className={`w-11 h-11 rounded-full border-4 flex items-center justify-center text-sm font-black text-white shadow-sm ${getNumberColor(num).bg} ${getNumberColor(num).border}`}>
                      {String(num).padStart(2, '0')}
                    </div>
                    <span className="text-[9px] font-bold text-stone-500">{getZodiacFromNumber(num)}</span>
                  </div>
                ))}
              </div>
              <span className="text-stone-300 font-black text-lg">+</span>
              <div className="flex flex-col items-center gap-1">
                <div className={`w-11 h-11 rounded-full border-4 flex items-center justify-center text-sm font-black text-white shadow-sm ${getNumberColor(drawFetchPreview.numbers[6]).bg} ${getNumberColor(drawFetchPreview.numbers[6]).border}`}>
                  {String(drawFetchPreview.numbers[6]).padStart(2, '0')}
                </div>
                <span className="text-[9px] font-bold text-emerald-600">{getZodiacFromNumber(drawFetchPreview.numbers[6])}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setDrawFetchPreview(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-stone-500 hover:bg-stone-100 transition-colors"
              >
                取消
              </button>
              <button
                onClick={() => {
                  setDrawNumbers(prev => ({ ...prev, [drawFetchPreview.type]: drawFetchPreview.numbers }));
                  setDrawFetchPreview(null);
                }}
                className="px-5 py-2 rounded-xl text-sm font-bold bg-stone-900 text-white hover:bg-stone-700 transition-colors shadow-sm"
              >
                确认填入
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
