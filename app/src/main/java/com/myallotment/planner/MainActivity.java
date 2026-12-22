package com.myallotment.planner;
import android.app.*;import android.os.*;import android.content.*;import android.net.Uri;import android.webkit.*;import android.print.PrintManager;import androidx.webkit.WebViewAssetLoader;import java.io.*;import java.nio.charset.StandardCharsets;
public class MainActivity extends Activity {
 WebView web; ValueCallback<Uri[]> chooser; String pending;
 final Handler backupHandler=new Handler(Looper.getMainLooper());
 final java.util.concurrent.ExecutorService backupWorker=java.util.concurrent.Executors.newSingleThreadExecutor();
 volatile String backupStatus="Not configured"; volatile boolean writing=false; String latestBackup; boolean dirty=false;
 android.content.SharedPreferences prefs(){return getSharedPreferences("auto_backup",MODE_PRIVATE);}
 final Runnable flushBackup=()->writeAutomatic();
 File recoveryDir(){File f=new File(getFilesDir(),"backup_history");f.mkdirs();return f;}
 void atomicSave(File file,String json)throws IOException{android.util.AtomicFile a=new android.util.AtomicFile(file);FileOutputStream o=a.startWrite();try{o.write(json.getBytes(StandardCharsets.UTF_8));a.finishWrite(o);}catch(IOException e){a.failWrite(o);throw e;}}
 void queueBackup(String json){if(json.equals(latestBackup))return;latestBackup=json;dirty=true;backupStatus="Saving local recovery copy…";backupWorker.execute(()->{try{atomicSave(new File(recoveryDir(),"pending.json"),json);}catch(Exception e){backupStatus="Local recovery failed: "+e.getMessage();}});backupHandler.removeCallbacks(flushBackup);backupHandler.postDelayed(flushBackup,30000);}
 void writeAutomatic(){if(writing||!dirty||latestBackup==null)return;final String json=latestBackup;final String uri=prefs().getString("uri","");if(uri.isEmpty()){backupStatus="Local recovery saved; choose backup destination";return;}writing=true;backupStatus="Writing backup…";backupWorker.execute(()->{boolean ok=false;try{File dir=recoveryDir();atomicSave(new File(dir,"version-"+System.currentTimeMillis()+".json"),json);File[] files=dir.listFiles((d,n)->n.startsWith("version-"));if(files!=null){java.util.Arrays.sort(files,java.util.Comparator.comparing(File::getName));for(int i=0;i<files.length-30;i++)files[i].delete();}try(OutputStream o=getContentResolver().openOutputStream(Uri.parse(uri),"wt")){if(o==null)throw new IOException("Destination unavailable");o.write(json.getBytes(StandardCharsets.UTF_8));}ok=true;}catch(Exception e){backupStatus="Backup pending — "+e.getMessage();}final boolean success=ok;runOnUiThread(()->{writing=false;if(success){dirty=!json.equals(latestBackup);prefs().edit().putLong("last",System.currentTimeMillis()).apply();backupStatus="Backup file written "+new java.util.Date();}if(dirty){backupHandler.removeCallbacks(flushBackup);backupHandler.postDelayed(flushBackup,success?30000:60000);}});});}
 @Override protected void onPause(){super.onPause();writeAutomatic();}
 @Override protected void onResume(){super.onResume();if(dirty)writeAutomatic();}
 static final String HOST="appassets.androidplatform.net";
 @Override public void onCreate(Bundle b){super.onCreate(b);web=new WebView(this);setContentView(web);WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(true);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setSupportMultipleWindows(false);
 WebViewAssetLoader loader=new WebViewAssetLoader.Builder().addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
 web.setWebViewClient(new WebViewClient(){@Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){return loader.shouldInterceptRequest(r.getUrl());} @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){Uri u=r.getUrl();if(HOST.equals(u.getHost()))return false;if("https".equals(u.getScheme())||"http".equals(u.getScheme())){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception ignored){} }return true;}});
 web.setWebChromeClient(new WebChromeClient(){@Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams p){if(chooser!=null)chooser.onReceiveValue(null);chooser=cb;try{startActivityForResult(p.createIntent(),10);}catch(Exception e){chooser=null;cb.onReceiveValue(null);}return true;}});
 web.addJavascriptInterface(new Bridge(),"AllotmentAndroid");web.loadUrl("https://"+HOST+"/assets/index.html"); }
 final java.util.concurrent.ExecutorService weatherWorker=java.util.concurrent.Executors.newSingleThreadExecutor();
 File metOfficeKeyFile(){return new File(getNoBackupFilesDir(),"met-office-key");}
 String readMetOfficeKey(){try(FileInputStream in=new android.util.AtomicFile(metOfficeKeyFile()).openRead()){byte[] b=new byte[4096];int n=in.read(b);return n>0?new String(b,0,n,StandardCharsets.UTF_8).trim():"";}catch(Exception e){return "";}}
 void sendWeatherResult(int requestId,int status,String body){
   final String js="window.metOfficeResult && window.metOfficeResult("+requestId+","+status+","+org.json.JSONObject.quote(body)+")";
   runOnUiThread(()->{if(!isFinishing()&&!isDestroyed()&&web!=null)web.evaluateJavascript(js,null);});
 }
 void fetchMetOffice(int requestId,String latitude,String longitude){
   java.net.HttpURLConnection conn=null;
   try{
     String key=readMetOfficeKey();
     if(key.isEmpty()){sendWeatherResult(requestId,401,"");return;}
     double lat=Double.parseDouble(latitude),lon=Double.parseDouble(longitude);
     if(!Double.isFinite(lat)||!Double.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180){sendWeatherResult(requestId,400,"");return;}
     String url="https://data.hub.api.metoffice.gov.uk/sitespecific/v0/point/daily?latitude="+lat+"&longitude="+lon+"&includeLocationName=true&excludeParameterMetadata=false";
     conn=(java.net.HttpURLConnection)new java.net.URL(url).openConnection();
     conn.setRequestMethod("GET");conn.setInstanceFollowRedirects(false);
     conn.setConnectTimeout(10000);conn.setReadTimeout(12000);
     conn.setRequestProperty("apikey",key);conn.setRequestProperty("Accept","application/json");
     int status=conn.getResponseCode();
     if(status!=200){sendWeatherResult(requestId,status,"");return;}
     try(InputStream in=conn.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
       byte[] buf=new byte[8192];int n;while((n=in.read(buf))!=-1){if(out.size()+n>2000000)throw new IOException("Forecast response too large");out.write(buf,0,n);}
       sendWeatherResult(requestId,status,new String(out.toByteArray(),StandardCharsets.UTF_8));
     }
   }catch(Exception e){sendWeatherResult(requestId,0,"");}
   finally{if(conn!=null)conn.disconnect();}
 }
 // Gemini uses a fixed HTTPS host and app-private, no-backup credential storage.
 final java.util.concurrent.ExecutorService aiWorker=java.util.concurrent.Executors.newSingleThreadExecutor();
 File geminiKeyFile(){return new File(getNoBackupFilesDir(),"gemini-api-key");}
 String readGeminiKey(){try(FileInputStream in=new android.util.AtomicFile(geminiKeyFile()).openRead()){byte[] b=new byte[1024];int n=in.read(b);return n>0?new String(b,0,n,StandardCharsets.UTF_8).trim():"";}catch(Exception e){return "";}}
 void sendGeminiResult(int requestId,int status,String body){
   final String js="window.geminiResult && window.geminiResult("+requestId+","+status+","+org.json.JSONObject.quote(body)+")";
   runOnUiThread(()->{if(!isFinishing()&&!isDestroyed()&&web!=null)web.evaluateJavascript(js,null);});
 }
 void fetchGemini(int requestId,String operation,String model,String payload){
   java.net.HttpURLConnection conn=null;
   try{
     String key=readGeminiKey();
     if(key.isEmpty()){sendGeminiResult(requestId,401,"{}");return;}
     boolean list="list".equals(operation),generate="generate".equals(operation);
     if(!list&&(!generate||model==null||!model.matches("[-A-Za-z0-9_.]{1,120}")||payload==null||payload.length()>12000000)){sendGeminiResult(requestId,400,"{}");return;}
     String url="https://generativelanguage.googleapis.com/v1beta/models"+(list?"?pageSize=100":"/"+model+":generateContent");
     conn=(java.net.HttpURLConnection)new java.net.URL(url).openConnection();
     conn.setInstanceFollowRedirects(false);conn.setConnectTimeout(12000);conn.setReadTimeout(65000);
     conn.setRequestProperty("x-goog-api-key",key);conn.setRequestProperty("Accept","application/json");
     if(generate){byte[] data=payload.getBytes(StandardCharsets.UTF_8);conn.setRequestMethod("POST");conn.setDoOutput(true);conn.setRequestProperty("Content-Type","application/json");conn.setFixedLengthStreamingMode(data.length);try(OutputStream out=conn.getOutputStream()){out.write(data);}}
     else conn.setRequestMethod("GET");
     int status=conn.getResponseCode();
     InputStream stream=status>=200&&status<300?conn.getInputStream():conn.getErrorStream();
     if(stream==null){sendGeminiResult(requestId,status,"{}");return;}
     try(InputStream in=stream;ByteArrayOutputStream out=new ByteArrayOutputStream()){
       byte[] buf=new byte[8192];int n;while((n=in.read(buf))!=-1){if(out.size()+n>3000000)throw new IOException("AI response too large");out.write(buf,0,n);}
       String body=new String(out.toByteArray(),StandardCharsets.UTF_8);
       sendGeminiResult(requestId,status,body.replace(key,"[redacted]"));
     }
   }catch(Exception e){sendGeminiResult(requestId,0,"{}");}
   finally{if(conn!=null)conn.disconnect();}
 }
 class Bridge {
 @JavascriptInterface public boolean hasGeminiKey(){return !readGeminiKey().isEmpty();}
 @JavascriptInterface public void setGeminiKey(String key){try{
   String k=key==null?"":key.trim();
   if(k.isEmpty()){new android.util.AtomicFile(geminiKeyFile()).delete();return;}
   if(k.length()<10||k.length()>512||k.matches(".*\\s.*"))throw new IllegalArgumentException("Invalid API key");
   atomicSave(geminiKeyFile(),k);
 }catch(IOException e){throw new IllegalStateException("Unable to store key");}}
 @JavascriptInterface public void geminiRequest(int requestId,String operation,String model,String body){aiWorker.execute(()->fetchGemini(requestId,operation,model,body));}
 @JavascriptInterface public void copyAiPrompt(String text){if(text==null||text.length()>200000)return;runOnUiThread(()->{try{android.content.ClipboardManager clipboard=(android.content.ClipboardManager)getSystemService(CLIPBOARD_SERVICE);if(clipboard==null)throw new IllegalStateException();clipboard.setPrimaryClip(android.content.ClipData.newPlainText("Allotment AI prompt",text));android.widget.Toast.makeText(MainActivity.this,"Prompt copied",android.widget.Toast.LENGTH_SHORT).show();}catch(Exception e){android.widget.Toast.makeText(MainActivity.this,"Select and copy the prompt manually",android.widget.Toast.LENGTH_LONG).show();}});}

 @JavascriptInterface public String weatherSettings(){android.content.SharedPreferences p=WeatherWorker.prefs(MainActivity.this);org.json.JSONObject j=new org.json.JSONObject();try{for(String k:new String[]{"enabled","frostOn","windOn","rainOn","heatOn"})j.put(k,p.getBoolean(k,!k.equals("enabled")));for(String k:new String[]{"frost","wind","rain","heat"})j.put(k,p.getFloat(k,k.equals("frost")?2:k.equals("wind")?35:k.equals("rain")?15:25));j.put("status",p.getString("status","Not checked yet"));}catch(Exception e){}return j.toString();}
 @JavascriptInterface public void weatherLocation(String loc,String name){WeatherWorker.prefs(MainActivity.this).edit().putString("loc",loc).putString("name",name).apply();}
 @JavascriptInterface public void weatherSave(String json){runOnUiThread(()->{try{org.json.JSONObject j=new org.json.JSONObject(json);android.content.SharedPreferences.Editor e=WeatherWorker.prefs(MainActivity.this).edit();for(String k:new String[]{"enabled","frostOn","windOn","rainOn","heatOn"})e.putBoolean(k,j.getBoolean(k));for(String k:new String[]{"frost","wind","rain","heat"})e.putFloat(k,(float)j.getDouble(k));e.remove("lastAlert").apply();if(j.getBoolean("enabled")){if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},71);WeatherWorker.schedule(MainActivity.this);}else{androidx.work.WorkManager.getInstance(MainActivity.this).cancelUniqueWork("weather");androidx.work.WorkManager.getInstance(MainActivity.this).cancelUniqueWork("weather-now");}}catch(Exception ex){android.widget.Toast.makeText(MainActivity.this,"Could not save alerts",1).show();}});}
 @JavascriptInterface public void weatherTest(){runOnUiThread(()->{if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},71);return;}WeatherWorker.notify(MainActivity.this,"Test weather notification","Your allotment notification channel is working.");});}
 @JavascriptInterface public void speakInput(){runOnUiThread(()->{try{Intent i=new Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH);i.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL,android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);i.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE,"en-GB");startActivityForResult(i,42);}catch(Exception e){android.widget.Toast.makeText(MainActivity.this,"Speech recognition unavailable",1).show();}});}
 @JavascriptInterface public boolean hasMetOfficeKey(){return !readMetOfficeKey().isEmpty();}
 @JavascriptInterface public void setMetOfficeKey(String key){try{
   String k=key==null?"":key.trim();
   if(k.isEmpty()){new android.util.AtomicFile(metOfficeKeyFile()).delete();return;}
   if(k.length()>2048||!k.matches("[!-~]+"))throw new IllegalArgumentException("Invalid API key");
   atomicSave(metOfficeKeyFile(),k);
 }catch(IOException e){throw new IllegalStateException("Unable to store key");}}
 @JavascriptInterface public void requestMetOffice(int requestId,String latitude,String longitude){
   weatherWorker.execute(()->fetchMetOffice(requestId,latitude,longitude));
 }
 @JavascriptInterface public void changed(String json){runOnUiThread(()->queueBackup(json));}
 @JavascriptInterface public String backupStatus(){return backupStatus;}
 @JavascriptInterface public void backupNow(){runOnUiThread(()->{dirty=true;writeAutomatic();});}
 @JavascriptInterface public void chooseAuto(){runOnUiThread(()->{Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.setType("application/json");i.addCategory(Intent.CATEGORY_OPENABLE);i.putExtra(Intent.EXTRA_TITLE,"allotment-auto-backup.json");i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);startActivityForResult(i,12);});}
 @JavascriptInterface public void exportBackup(String json){runOnUiThread(()->{pending=json;Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.setType("application/json");i.addCategory(Intent.CATEGORY_OPENABLE);i.putExtra(Intent.EXTRA_TITLE,"allotment-backup.json");startActivityForResult(i,11);});} @JavascriptInterface public void print(){runOnUiThread(()->((PrintManager)getSystemService(PRINT_SERVICE)).print("Allotment",web.createPrintDocumentAdapter("Allotment"),null));}}
 @Override protected void onActivityResult(int req,int result,Intent data){super.onActivityResult(req,result,data);if(req==42&&result==RESULT_OK&&data!=null){java.util.ArrayList<String> words=data.getStringArrayListExtra(android.speech.RecognizerIntent.EXTRA_RESULTS);if(words!=null&&!words.isEmpty())web.evaluateJavascript("smartVoiceResult("+org.json.JSONObject.quote(words.get(0))+")",null);}if(req==12&&result==RESULT_OK&&data!=null&&data.getData()!=null){try{Uri u=data.getData();getContentResolver().takePersistableUriPermission(u,data.getFlags()&(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION));prefs().edit().putString("uri",u.toString()).apply();dirty=true;writeAutomatic();}catch(Exception e){backupStatus="Provider does not grant persistent access; use manual export";}}if(req==10&&chooser!=null){chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));chooser=null;}if(req==11&&result==RESULT_OK&&data!=null&&pending!=null){try(OutputStream o=getContentResolver().openOutputStream(data.getData())){o.write(pending.getBytes(StandardCharsets.UTF_8));android.widget.Toast.makeText(this,"Backup saved",0).show();}catch(Exception e){android.widget.Toast.makeText(this,"Backup failed",1).show();}finally{pending=null;}}}
 @Override public void onBackPressed(){if(web.canGoBack())web.goBack();else new AlertDialog.Builder(this).setMessage("Close Allotment Planner?").setNegativeButton("Cancel",null).setPositiveButton("Close",(d,w)->finish()).show();}
}
