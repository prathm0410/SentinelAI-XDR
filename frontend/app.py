"""
SentinelAI XDR - FUI Dashboard (Apple Vision Pro x Bloomberg Terminal)
"""

import os
import streamlit as st
from components.globe import render_hero_globe

st.set_page_config(page_title="SentinelAI XDR | HUD", page_icon="👁️", layout="wide", initial_sidebar_state="collapsed")

def load_css():
    css_path = os.path.join(os.path.dirname(__file__), "styles", "main.css")
    with open(css_path, "r") as f:
        st.markdown(f"<style>{f.read()}</style>", unsafe_allow_html=True)

def main():
    load_css()
    
    # Ambient Background
    st.markdown('<div class="particle-field"></div>', unsafe_allow_html=True)

    # Master Title
    st.markdown('<div class="global-title">SENTINEL O.S. // KERNEL ONLINE</div>', unsafe_allow_html=True)

    # DENSE 3D FUI LAYOUT
    left_col, center_col, right_col = st.columns([1, 2, 1])

    # ------------------ LEFT COLUMN (SOC METRICS & HEALTH) ------------------
    with left_col:
        st.markdown('<div class="hud-panel hud-left">', unsafe_allow_html=True)
        st.markdown('<div class="fui-header">SOC METRICS <span style="color: var(--success)">[SYNCED]</span></div>', unsafe_allow_html=True)
        st.markdown('<div class="fui-value">99.9%</div><div class="fui-label" style="margin-bottom: 16px;">Network Integrity</div>', unsafe_allow_html=True)
        st.markdown('<div class="fui-value" style="color: var(--primary);">12.4K</div><div class="fui-label">Packets / Sec</div>', unsafe_allow_html=True)
        st.markdown('</div>', unsafe_allow_html=True)

        st.markdown('<div class="hud-panel hud-left">', unsafe_allow_html=True)
        st.markdown('<div class="fui-header">AGENT STATUS <span class="blinking-dot" style="background:var(--success);box-shadow:none;"></span></div>', unsafe_allow_html=True)
        st.markdown('''
            <div class="fui-list-item"><span>EmailAgent</span> <span style="color:var(--success)">IDLE</span></div>
            <div class="fui-list-item"><span>LogAgent</span> <span style="color:var(--primary)">SCANNING</span></div>
            <div class="fui-list-item"><span>Coordinator</span> <span style="color:var(--success)">READY</span></div>
        ''', unsafe_allow_html=True)
        st.markdown('</div>', unsafe_allow_html=True)

        st.markdown('<div class="hud-panel hud-left">', unsafe_allow_html=True)
        st.markdown('<div class="fui-header">SYSTEM HEALTH</div>', unsafe_allow_html=True)
        st.progress(85)
        st.markdown('<div class="fui-label" style="margin-top:8px;">Memory Allocation</div>', unsafe_allow_html=True)
        st.markdown('</div>', unsafe_allow_html=True)

    # ------------------ CENTER COLUMN (GLOBE & CONSOLE) ------------------
    with center_col:
        st.markdown('<div class="hud-panel hud-center" style="padding: 0; border-color: var(--primary);">', unsafe_allow_html=True)
        st.markdown('<div class="fui-header" style="margin: 20px; border: none;">GLOBAL THREAT MAP <span style="color: var(--primary)">[LIVE]</span></div>', unsafe_allow_html=True)
        
        # Globe is now merely a widget inside the center panel
        render_hero_globe(height=380)
        
        st.markdown('</div>', unsafe_allow_html=True)

        st.markdown('<div class="hud-panel hud-center">', unsafe_allow_html=True)
        st.markdown('<div class="fui-header">LIVE CONSOLE STREAM</div>', unsafe_allow_html=True)
        st.markdown('''
            <div class="console-box">
                > Initializing SentinelAI Kernel... OK<br>
                > Bypassing mainframe firewall... OK<br>
                > Establishing neural uplink... OK<br>
                > [WARNING] Awaiting evidence injection from POST /api/v1/investigate...<br>
                > ...<br>
                <span style="animation: blink 1s infinite;">_</span>
            </div>
        ''', unsafe_allow_html=True)
        st.markdown('</div>', unsafe_allow_html=True)

    # ------------------ RIGHT COLUMN (THREAT INTEL & FEEDS) ------------------
    with right_col:
        st.markdown('<div class="hud-panel hud-right">', unsafe_allow_html=True)
        st.markdown('<div class="fui-header">THREAT METER <span class="blinking-dot"></span></div>', unsafe_allow_html=True)
        st.markdown('<div class="fui-value" style="color: var(--danger);">HIGH</div><div class="fui-label">Global Risk Level</div>', unsafe_allow_html=True)
        st.markdown('</div>', unsafe_allow_html=True)

        st.markdown('<div class="hud-panel hud-right">', unsafe_allow_html=True)
        st.markdown('<div class="fui-header">LIVE THREAT FEED</div>', unsafe_allow_html=True)
        st.markdown('''
            <div class="fui-list-item danger"><span>SSH Brute Force</span> <span>192.168.x.x</span></div>
            <div class="fui-list-item"><span>Phishing Email</span> <span>Blocked</span></div>
            <div class="fui-list-item danger"><span>Port Scan</span> <span>10.0.x.x</span></div>
            <div class="fui-list-item"><span>Malware Payload</span> <span>Isolated</span></div>
            <div class="fui-list-item danger"><span>Privilege Esc</span> <span>Root</span></div>
        ''', unsafe_allow_html=True)
        st.markdown('</div>', unsafe_allow_html=True)

        st.markdown('<div class="hud-panel hud-right">', unsafe_allow_html=True)
        st.markdown('<div class="fui-header">ATTACK HEATMAP</div>', unsafe_allow_html=True)
        st.markdown('''
            <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; margin-top: 10px;">
                <div style="height: 20px; background: var(--danger); opacity: 0.8;"></div>
                <div style="height: 20px; background: var(--primary); opacity: 0.3;"></div>
                <div style="height: 20px; background: var(--danger); opacity: 1.0;"></div>
                <div style="height: 20px; background: var(--primary); opacity: 0.1;"></div>
                <div style="height: 20px; background: var(--primary); opacity: 0.4;"></div>
                <div style="height: 20px; background: var(--warning); opacity: 0.8;"></div>
                <div style="height: 20px; background: var(--danger); opacity: 0.6;"></div>
                <div style="height: 20px; background: var(--primary); opacity: 0.2;"></div>
            </div>
            <div class="fui-label" style="margin-top: 8px;">Density Matrix</div>
        ''', unsafe_allow_html=True)
        st.markdown('</div>', unsafe_allow_html=True)


if __name__ == "__main__":
    main()
