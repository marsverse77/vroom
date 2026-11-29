package com.vroombuddies.game;

import android.view.ViewGroup;
import android.webkit.WebView;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;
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
    private void screen(String expected) throws Exception {
        long deadline=System.currentTimeMillis()+60000;
        while(System.currentTimeMillis()<deadline){if(js("window.vroomDiagnostics && window.vroomDiagnostics().screen").equals("\""+expected+"\""))return;Thread.sleep(200);}
        fail("Did not reach "+expected+": "+js("document.body.innerText"));
    }
    private void click(String action) throws Exception {assertEquals("true",js("(()=>{let b=document.querySelector('[data-action=\""+action+"\"]'); if(!b)return false;b.click();return true})()"));}
    @Test public void offlineGameCanStartRacePauseAndReturnHome() throws Exception {
        try(ActivityScenario<GameActivity> scenario=ActivityScenario.launch(GameActivity.class)){
            scenario.onActivity(activity -> web=(WebView)((ViewGroup)activity.findViewById(android.R.id.content)).getChildAt(0));
            screen("home"); assertEquals("true",js("!!document.querySelector('canvas').getContext('webgl2')"));
            assertEquals("\"undefined\"",js("typeof window.vroomQA"));
            click("cars");screen("cars");click("paint");screen("paint");click("tracks");screen("tracks");click("race");screen("race");
            long movingDeadline=System.currentTimeMillis()+90000;
            while(System.currentTimeMillis()<movingDeadline&&!js("window.vroomDiagnostics().race.stars>0").equals("true"))Thread.sleep(400);
            assertEquals("true",js("window.vroomDiagnostics().race.stars>0"));
            assertEquals("true",js("document.querySelector('#rank').textContent.endsWith('/8')"));
            assertEquals("true",js("document.querySelector('#speed').textContent > 0"));
            assertEquals("true",js("document.querySelectorAll('.wheel-half').length===2"));
            assertEquals("true",js("window.vroomDiagnostics().graphics.chunks<=8"));
            click("pause");String frozen=js("window.vroomDiagnostics().race.time");Thread.sleep(300);assertEquals(frozen,js("window.vroomDiagnostics().race.time"));
            click("resume");assertEquals("false",js("window.vroomDiagnostics().paused"));
            js("window.vroomNativePause()");assertEquals("true",js("window.vroomDiagnostics().paused"));
            js("window.vroomBack()");screen("home");
            assertEquals("true",js("Array.from(document.images).filter(i=>i.offsetWidth>0).every(i=>i.complete&&i.naturalWidth>0)"));
        }
    }
}
