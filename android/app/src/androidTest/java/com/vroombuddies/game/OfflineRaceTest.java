package com.vroombuddies.game;

import android.os.ParcelFileDescriptor;
import android.os.SystemClock;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.ViewGroup;
import android.webkit.WebView;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/** Runs against the offline, packaged release assets in an Android WebView. */
@RunWith(AndroidJUnit4.class)
public class OfflineRaceTest {
    private WebView web;
    private String js(String source) throws Exception {
        AtomicReference<String> answer = new AtomicReference<>(); CountDownLatch done = new CountDownLatch(1);
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> web.evaluateJavascript(source, value -> { answer.set(value); done.countDown(); }));
        assertTrue("WebView callback timed out: "+source, done.await(45, TimeUnit.SECONDS)); return answer.get();
    }
    private void waitFor(String expression, long timeoutMs) throws Exception {
        long deadline=SystemClock.uptimeMillis()+timeoutMs;
        while(SystemClock.uptimeMillis()<deadline){
            if("true".equals(js(expression))) return;
            SystemClock.sleep(200);
        }
        fail("Timed out waiting for "+expression+": "+js("document.body.innerText"));
    }
    private void screen(String expected) throws Exception {
        waitFor("window.vroomDiagnostics && window.vroomDiagnostics().screen==="+JSONObject.quote(expected),60000);
    }
    private void useShortLandscapeViewport() throws Exception {
        JSONArray viewport = new JSONArray(js("[innerWidth,innerHeight,devicePixelRatio]"));
        int width = viewport.getInt(0), height = viewport.getInt(1);
        int targetWidth = Math.min(844,width), targetHeight = Math.min(390,height);
        double scale = viewport.getDouble(2);
        // Shrink only the test WebView. Subtracting the CSS-size difference in
        // physical pixels preserves the original padding for system bars and cutouts.
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
            ViewGroup.LayoutParams layout = web.getLayoutParams();
            layout.width = web.getWidth() - (int)Math.round((width-targetWidth)*scale);
            layout.height = web.getHeight() - (int)Math.round((height-targetHeight)*scale);
            web.setLayoutParams(layout);
        });
        waitFor("Math.abs(innerWidth-"+targetWidth+")<=1 && Math.abs(innerHeight-"+targetHeight+")<=1",10000);
    }
    private void tapVisible(String selector) throws Exception {
        // Read the visible CSS position, then send a native screen tap. A DOM click()
        // or automatic scroll would also activate an offscreen button.
        String point = js("(()=>{const b=document.querySelector(" + JSONObject.quote(selector)
            + ");if(!b)return null;const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;"
            + "if(r.width<=0||r.height<=0||r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1"
            + "||!b.contains(document.elementFromPoint(x,y)))return null;return [x/innerWidth,y/innerHeight]})()");
        assertNotEquals("Control must be visible and tappable: " + selector, "null", point);
        JSONArray position = new JSONArray(point);
        float[] screenPoint = new float[2];
        double x = position.getDouble(0), y = position.getDouble(1);
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
            int[] origin = new int[2];
            web.getLocationOnScreen(origin);
            screenPoint[0] = (float)(origin[0] + web.getPaddingLeft() + x*(web.getWidth()-web.getPaddingLeft()-web.getPaddingRight()));
            screenPoint[1] = (float)(origin[1] + web.getPaddingTop() + y*(web.getHeight()-web.getPaddingTop()-web.getPaddingBottom()));
        });
        long down = SystemClock.uptimeMillis();
        for (int action : new int[]{MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP}) {
            MotionEvent event = MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, screenPoint[0], screenPoint[1], 0);
            event.setSource(InputDevice.SOURCE_TOUCHSCREEN);
            try {
                InstrumentationRegistry.getInstrumentation().sendPointerSync(event);
            } finally {
                event.recycle();
            }
        }
    }
    private String immersiveTutorialSetting(String operation) throws Exception {
        ParcelFileDescriptor result=InstrumentationRegistry.getInstrumentation().getUiAutomation()
            .executeShellCommand("settings "+operation);
        try(BufferedReader output=new BufferedReader(new InputStreamReader(
            new ParcelFileDescriptor.AutoCloseInputStream(result),StandardCharsets.UTF_8))){
            return output.readLine();
        }
    }
    @Test public void offlineGameCanStartRacePauseAndReturnHome() throws Exception {
        // Fresh emulators display a system tutorial whose window intercepts the
        // first Back key even while underlying game controls respond to taps.
        boolean firstLaunch="null".equals(immersiveTutorialSetting("get secure immersive_mode_confirmations"));
        try {
            if(firstLaunch) {
                immersiveTutorialSetting("put secure immersive_mode_confirmations confirmed");
                assertEquals("confirmed",immersiveTutorialSetting("get secure immersive_mode_confirmations"));
            }
            runOfflineRaceFlow();
        } finally {
            if(firstLaunch) immersiveTutorialSetting("delete secure immersive_mode_confirmations");
        }
    }
    private void runOfflineRaceFlow() throws Exception {
        try(ActivityScenario<GameActivity> scenario=ActivityScenario.launch(GameActivity.class)){
            scenario.onActivity(activity -> web=(WebView)((ViewGroup)activity.findViewById(android.R.id.content)).getChildAt(0));
            screen("home"); assertEquals("true",js("!!document.querySelector('canvas').getContext('webgl2')"));
            assertEquals("\"undefined\"",js("typeof window.vroomQA"));
            useShortLandscapeViewport();
            tapVisible(".go-button");screen("cars");
            tapVisible(".garage-footer [data-action=paint]");screen("paint");
            tapVisible(".garage-footer [data-action=tracks]");screen("tracks");
            InstrumentationRegistry.getInstrumentation().sendKeyDownUpSync(KeyEvent.KEYCODE_BACK);
            screen("paint");
            tapVisible(".garage-footer [data-action=tracks]");screen("tracks");
            String listOffset = js("(()=>{const l=document.querySelector('.track-browser');l.scrollTop=l.scrollHeight;return l.scrollTop})()");
            assertTrue("Last map must require browsing",Double.parseDouble(listOffset)>0);
            tapVisible("[data-action=track][data-index='19']");
            waitFor("document.querySelector(\"[data-action=track][data-index='19']\").getAttribute('aria-pressed')==='true'",10000);
            assertEquals("Selecting Galaxy should keep the list in place",listOffset,js("document.querySelector('.track-browser').scrollTop"));
            tapVisible("[data-action=race]");screen("race");
            assertEquals("true",js("window.vroomDiagnostics().track==='galaxy'"));
            waitFor("window.vroomDiagnostics().race.stars>0",90000);
            assertEquals("true",js("document.querySelector('#rank').textContent.endsWith('/8')"));
            assertEquals("true",js("document.querySelector('#speed').textContent > 0"));
            assertEquals("true",js("document.querySelectorAll('.wheel-half').length===2"));
            assertEquals("true",js("window.vroomDiagnostics().graphics.chunks<=8"));
            tapVisible("[data-action=pause]");waitFor("window.vroomDiagnostics().paused",10000);String frozen=js("window.vroomDiagnostics().race.time");Thread.sleep(300);assertEquals(frozen,js("window.vroomDiagnostics().race.time"));
            tapVisible("[data-action=resume]");waitFor("!window.vroomDiagnostics().paused",10000);
            js("window.vroomNativePause()");assertEquals("true",js("window.vroomDiagnostics().paused"));
            InstrumentationRegistry.getInstrumentation().sendKeyDownUpSync(KeyEvent.KEYCODE_BACK);screen("home");
            assertEquals("true",js("Array.from(document.images).filter(i=>i.offsetWidth>0).every(i=>i.complete&&i.naturalWidth>0)"));
        }
    }
}
