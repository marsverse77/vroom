package com.vroombuddies.game;

import android.os.SystemClock;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.ViewGroup;
import android.webkit.WebView;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.uiautomator.By;
import androidx.test.uiautomator.UiDevice;
import androidx.test.uiautomator.UiObject2;
import androidx.test.uiautomator.StaleObjectException;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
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
    private float[] visiblePoint(String selector, double across, double down) throws Exception {
        // Read the visible CSS position, then send a native screen tap. A DOM click()
        // or automatic scroll would also activate an offscreen button.
        String probe = "(()=>{const b=document.querySelector(" + JSONObject.quote(selector)
            + ");if(!b)return {problem:'missing',screen:document.body.innerText.slice(0,440)};"
            + "const r=b.getBoundingClientRect(),x=r.x+r.width*"+across+",y=r.y+r.height*"+down+";"
            + "const hit=document.elementFromPoint(x,y);"
            + "if(r.width<=0||r.height<=0||r.left < -1||r.top < -1||r.right>innerWidth+1||r.bottom>innerHeight+1"
            + "||!b.contains(hit))return {rect:r.toJSON(),viewport:[innerWidth,innerHeight],hit:hit?.outerHTML.slice(0,200)};"
            + "return [x/innerWidth,y/innerHeight]})()";
        // A resize can update CSS dimensions before Android has submitted the
        // matching compositor frame. Require the same reachable point twice.
        String previous = "", point = "";
        boolean settled = false;
        long deadline = SystemClock.uptimeMillis() + 15000;
        while (SystemClock.uptimeMillis() < deadline) {
            point = js(probe);
            if (point.startsWith("[") && point.equals(previous)) { settled = true; break; }
            previous = point;
            SystemClock.sleep(100);
        }
        assertTrue("Control must settle visibly under the finger: " + selector + " " + point,
                   settled);
        JSONArray position = new JSONArray(point);
        float[] screenPoint = new float[2];
        double x = position.getDouble(0), y = position.getDouble(1);
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
            int[] origin = new int[2];
            web.getLocationOnScreen(origin);
            screenPoint[0] = (float)(origin[0] + web.getPaddingLeft() + x*(web.getWidth()-web.getPaddingLeft()-web.getPaddingRight()));
            screenPoint[1] = (float)(origin[1] + web.getPaddingTop() + y*(web.getHeight()-web.getPaddingTop()-web.getPaddingBottom()));
        });
        return screenPoint;
    }
    private void tapVisible(String selector) throws Exception {
        float[] screenPoint = visiblePoint(selector, .5, .5);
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
    private void swipeGarage(float[] from, float[] to) {
        long down = SystemClock.uptimeMillis();
        int steps = 16;
        for (int step = 0; step <= steps; step++) {
            float fraction = (float) step / steps;
            int action = step == 0 ? MotionEvent.ACTION_DOWN : step == steps ? MotionEvent.ACTION_UP : MotionEvent.ACTION_MOVE;
            MotionEvent event = MotionEvent.obtain(down, SystemClock.uptimeMillis(), action,
                    from[0] + fraction*(to[0]-from[0]), from[1] + fraction*(to[1]-from[1]), 0);
            event.setSource(InputDevice.SOURCE_TOUCHSCREEN);
            try { InstrumentationRegistry.getInstrumentation().sendPointerSync(event); }
            finally { event.recycle(); }
            if (step < steps) SystemClock.sleep(16);
        }
    }
    private void dismissBootDialog(UiObject2 button) {
        try {
            button.click();
        } catch (StaleObjectException dismissedDuringRotation) {
            // Android removed or recreated this dialog between lookup and tap.
            // The caller rechecks the current windows and waits for game focus.
        }
        SystemClock.sleep(200);
    }
    private void waitForGameWindow(UiDevice device) throws Exception {
        AtomicBoolean focused = new AtomicBoolean();
        long deadline = SystemClock.uptimeMillis() + 30000;
        do {
            // The Google APIs emulator can leave a Pixel Launcher ANR over the
            // newly installed game during boot. Only dismiss a launcher failure.
            UiObject2 closeLauncher = device.findObject(By.res("android", "aerr_close"));
            if (closeLauncher != null && (device.hasObject(By.textContains("Pixel Launcher"))
                    || device.hasObject(By.textContains("com.google.android.apps.nexuslauncher")))) {
                dismissBootDialog(closeLauncher);
                continue;
            }
            UiObject2 fullscreenPrompt = device.findObject(By.res("android", "ok"));
            if (fullscreenPrompt != null) {
                dismissBootDialog(fullscreenPrompt);
                continue;
            }
            InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> focused.set(web.hasWindowFocus()));
            if (focused.get()) return;
            SystemClock.sleep(200);
        } while (SystemClock.uptimeMillis() < deadline);
        fail("Game window did not receive focus. " + device.executeShellCommand(
                "dumpsys window | grep -E 'mCurrentFocus|mFocusedApp|Application Not Responding'"));
    }
    @Test public void offlineGameCanStartRacePauseAndReturnHome() throws Exception {
        UiDevice device = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation());
        try(ActivityScenario<GameActivity> scenario=ActivityScenario.launch(GameActivity.class)){
            scenario.onActivity(activity -> web=(WebView)((ViewGroup)activity.findViewById(android.R.id.content)).getChildAt(0));
            screen("home"); assertEquals("true",js("!!document.querySelector('canvas').getContext('webgl2')"));
            assertEquals("\"undefined\"",js("typeof window.vroomQA"));
            waitForGameWindow(device);
            useShortLandscapeViewport();
            tapVisible(".go-button");screen("cars");
            waitFor("window.vroomDiagnostics().audio.music==='garage'",30000);
            waitForGameWindow(device);
            double angle = Double.parseDouble(js("window.vroomDiagnostics().garageAngle"));
            float[] from = visiblePoint(".garage-turntable", .4, .55);
            float[] to = visiblePoint(".garage-turntable", .67, .55);
            swipeGarage(from, to);
            waitFor("Math.abs(Math.sin((window.vroomDiagnostics().garageAngle-"+angle+")/2))>.12",5000);
            tapVisible(".garage-footer [data-action=paint]");screen("paint");
            tapVisible(".garage-footer [data-action=tracks]");screen("tracks");
            waitForGameWindow(device);
            // Exercise the system key and assert the actual destination. A WebView
            // screen change does not always emit UiDevice.pressBack's window event.
            InstrumentationRegistry.getInstrumentation().sendKeyDownUpSync(KeyEvent.KEYCODE_BACK);
            screen("paint");
            tapVisible(".garage-footer [data-action=tracks]");screen("tracks");
            assertEquals("50",js("document.querySelectorAll('.track-card').length"));
            String listOffset = js("(()=>{const l=document.querySelector('.track-browser');l.scrollTop=l.scrollHeight;return l.scrollTop})()");
            assertTrue("Last map must require browsing",Double.parseDouble(listOffset)>0);
            tapVisible("[data-action=track][data-index='49']");
            waitFor("document.querySelector(\"[data-action=track][data-index='49']\").getAttribute('aria-pressed')==='true'",10000);
            assertEquals("Selecting Paper should keep the list in place",listOffset,js("document.querySelector('.track-browser').scrollTop"));
            tapVisible("[data-action=race]");screen("race");
            assertEquals("true",js("window.vroomDiagnostics().track==='paper' && window.vroomDiagnostics().race.lap===1 && window.vroomDiagnostics().race.laps===3"));
            waitFor("window.vroomDiagnostics().audio.music==='paper' && window.vroomDiagnostics().audio.ambience",30000);
            waitFor("window.vroomDiagnostics().race.stars>0",90000);
            assertEquals("true",js("document.querySelector('#lap').textContent==='LAP 1 / 3'"));
            assertEquals("true",js("document.querySelector('#rank').textContent.endsWith('/8')"));
            assertEquals("true",js("document.querySelector('#speed').textContent > 0"));
            assertEquals("true",js("document.querySelectorAll('.wheel-half').length===2"));
            assertEquals("true",js("window.vroomDiagnostics().graphics.chunks<=8"));
            tapVisible("[data-action=pause]");waitFor("window.vroomDiagnostics().paused",10000);String frozen=js("window.vroomDiagnostics().race.time");Thread.sleep(300);assertEquals(frozen,js("window.vroomDiagnostics().race.time"));
            waitFor("window.vroomDiagnostics().audio.music===null && !window.vroomDiagnostics().audio.ambience",10000);
            tapVisible("[data-action=resume]");waitFor("!window.vroomDiagnostics().paused",10000);
            waitFor("window.vroomDiagnostics().audio.music==='paper' && window.vroomDiagnostics().audio.ambience",30000);
            js("window.vroomNativePause()");assertEquals("true",js("window.vroomDiagnostics().paused"));
            InstrumentationRegistry.getInstrumentation().sendKeyDownUpSync(KeyEvent.KEYCODE_BACK);screen("home");
            assertEquals("true",js("Array.from(document.images).filter(i=>i.offsetWidth>0).every(i=>i.complete&&i.naturalWidth>0)"));
        }
    }
}
