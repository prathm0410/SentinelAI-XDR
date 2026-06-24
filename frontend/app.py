import streamlit as st
import requests

# SentinelAI XDR Settings
VERSION = "1.0.0"
API_URL = "http://localhost:8000/api/v1/system/health"

st.set_page_config(
    page_title="SentinelAI XDR",
    page_icon="🛡️",
    layout="wide",
    initial_sidebar_state="expanded"
)

def check_backend_status():
    """ Verify connection to the FastAPI backend. """
    try:
        response = requests.get(API_URL, timeout=2)
        if response.status_code == 200:
            return True
    except requests.ConnectionError:
        return False
    return False

def main():
    st.title("🛡️ SentinelAI XDR")
    st.subheader("Autonomous Multi-Agent Security Operations Platform")
    
    st.divider()
    
    col1, col2, col3 = st.columns(3)
    
    with col1:
        st.metric(label="Version", value=VERSION)
        
    with col2:
        status = "Online" if check_backend_status() else "Offline"
        color = "normal" if status == "Online" else "inverse"
        st.metric(label="System Status", value=status, delta="Backend Connection", delta_color=color)
        
    with col3:
        st.metric(label="Active Agents", value="0", delta="Ready")
        
    st.divider()
    
    st.info("The investigation workspace is currently initializing. Awaiting core agent integration.")

if __name__ == "__main__":
    main()
