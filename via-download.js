// ==UserScript==
// @name         M3U8 一键下载到 IDM (自动文件名)
// @namespace    https://via-browser.com/
// @version      1.1
// @description  提取页面 M3U8，调用 IDM 下载，并以网页标题命名
// @author       你
// @match        *://*/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    const IDM_PACKAGE = 'idm.internet.download.manager';

    // 样式不变
    const style = document.createElement('style');
    style.textContent = `
        #m3u8-dl-btn {
            position: fixed;
            bottom: 80px;
            right: 20px;
            z-index: 99999;
            width: 56px;
            height: 56px;
            border-radius: 50%;
            background: #2196F3;
            box-shadow: 0 4px 10px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-content: center;
            color: #fff;
            font-size: 24px;
            font-weight: bold;
            cursor: pointer;
            user-select: none;
            transition: transform 0.2s;
        }
        #m3u8-dl-btn:active {
            transform: scale(0.9);
        }
        .m3u8-dialog {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: #fff;
            border-radius: 12px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.3);
            z-index: 100000;
            width: 85%;
            max-width: 360px;
            padding: 20px;
            font-family: sans-serif;
            color: #333;
        }
        .m3u8-dialog h3 {
            margin: 0 0 15px;
            font-size: 18px;
        }
        .m3u8-list {
            max-height: 200px;
            overflow-y: auto;
            margin-bottom: 15px;
        }
        .m3u8-item {
            padding: 10px;
            border: 1px solid #ddd;
            border-radius: 8px;
            margin-bottom: 8px;
            word-break: break-all;
            font-size: 13px;
            background: #fafafa;
            cursor: pointer;
            transition: background 0.2s;
        }
        .m3u8-item:hover {
            background: #e3f2fd;
        }
        .m3u8-close {
            display: block;
            width: 100%;
            padding: 10px;
            background: #ccc;
            border: none;
            border-radius: 8px;
            font-size: 16px;
            cursor: pointer;
        }
    `;
    document.head.appendChild(style);

    // 提取 M3U8（与原脚本相同）
    function extractM3U8Urls() {
        const urls = new Set();
        const base = location.href;

        document.querySelectorAll('video, video source, source').forEach(el => {
            let src = el.src || el.getAttribute('src');
            if (src && /\.m3u8($|\?)/i.test(src)) {
                urls.add(new URL(src, base).href);
            }
        });

        const scripts = document.querySelectorAll('script');
        scripts.forEach(script => {
            const text = script.textContent || script.innerText || '';
            const matches = text.match(/https?:\/\/[^\s"'<>]+\.m3u8[^\s"'<>]*/gi);
            if (matches) {
                matches.forEach(url => urls.add(url));
            }
        });

        const relMatches = document.documentElement.innerHTML.match(/(['"`])([^'"`\s]*\.m3u8[^'"`\s]*?)\1/gi);
        if (relMatches) {
            relMatches.forEach(str => {
                const cleaned = str.replace(/^['"`]|['"`]$/g, '');
                const abs = new URL(cleaned, base).href;
                if (/\.m3u8($|\?)/i.test(abs)) {
                    urls.add(abs);
                }
            });
        }

        return Array.from(urls);
    }

    // ★ 核心修改：用网页标题作为文件名传给 IDM
    function downloadWithIDM(m3u8Url) {
        // 获取网页标题，如果为空则使用当前日期
        let title = document.title.trim();
        if (!title) title = 'video_' + new Date().toISOString().slice(0,10);
        // 对标题进行编码，以便安全放入 intent URI
        const encodedTitle = encodeURIComponent(title);
        const scheme = m3u8Url.startsWith('http:') ? 'http' : 'https';
        const hostAndPath = m3u8Url.replace(/^https?:\/\//, '');
        const intentUrl = `intent://${hostAndPath}#Intent;scheme=${scheme};package=${IDM_PACKAGE};S.title=${encodedTitle};end`;
        window.location.href = intentUrl;
    }

    function showDialog(urls) {
        const oldDialog = document.querySelector('.m3u8-dialog');
        if (oldDialog) oldDialog.remove();

        const dialog = document.createElement('div');
        dialog.className = 'm3u8-dialog';
        dialog.innerHTML = `
            <h3>选择要下载的 M3U8 视频</h3>
            <div class="m3u8-list">
                ${urls.map(url => `<div class="m3u8-item" data-url="${encodeURIComponent(url)}">${url}</div>`).join('')}
            </div>
            <button class="m3u8-close">关闭</button>
        `;
        document.body.appendChild(dialog);

        dialog.querySelectorAll('.m3u8-item').forEach(item => {
            item.addEventListener('click', () => {
                const url = decodeURIComponent(item.dataset.url);
                downloadWithIDM(url);
                dialog.remove();
            });
        });

        dialog.querySelector('.m3u8-close').addEventListener('click', () => {
            dialog.remove();
        });
    }

    function onDownloadButtonClick() {
        const urls = extractM3U8Urls();
        if (urls.length === 0) {
            alert('未检测到 M3U8 视频地址');
            return;
        }
        if (urls.length === 1) {
            downloadWithIDM(urls[0]);
        } else {
            showDialog(urls);
        }
    }

    function addFloatingButton() {
        const btn = document.createElement('div');
        btn.id = 'm3u8-dl-btn';
        btn.title = '下载 M3U8 视频';
        btn.innerHTML = '⬇';
        btn.addEventListener('click', onDownloadButtonClick);
        document.body.appendChild(btn);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', addFloatingButton);
    } else {
        addFloatingButton();
    }

})();
