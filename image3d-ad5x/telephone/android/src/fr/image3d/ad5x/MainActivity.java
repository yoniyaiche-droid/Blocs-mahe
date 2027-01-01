package fr.image3d.ad5x;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.Arrays;
import java.util.List;

/** Affiche la page Image3D contenue dans l'application, et lui donne accès aux photos et aux téléchargements. */
public class MainActivity extends Activity {
    private static final int CHOIX_PHOTO = 1;
    /** Adresse réservée par Android aux pages contenues dans une application : elle ne passe pas par Internet. */
    private static final String ADRESSE = "https://appassets.androidplatform.net/";
    /** Les seuls serveurs joignables : ceux de la sculpture par IA et la vérification de la clé (atelier.js). Tout le reste est refusé. */
    private static final List<String> SERVEURS = Arrays.asList("upsampler-trellis-2.hf.space", "trellis-community-trellis.hf.space", "vast-ai-triposg.hf.space", "huggingface.co");
    private WebView vue;
    private ValueCallback<Uri[]> attente;

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        vue = new WebView(this);
        vue.setBackgroundColor(0xFF0F2A2E);
        WebSettings r = vue.getSettings();
        r.setJavaScriptEnabled(true);
        r.setDomStorageEnabled(true);                       // réglages et bobines retenus
        r.setTextZoom(Math.min(r.getTextZoom(), 115));      // au-delà, les boutons ne tiennent plus en largeur
        vue.addJavascriptInterface(new Telephone(), "Telephone");
        vue.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
                if ("https".equals(q.getUrl().getScheme()) && "huggingface.co".equals(q.getUrl().getHost())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, q.getUrl()));      // création de la clé : dans le navigateur
                    } catch (ActivityNotFoundException e) {
                        Toast.makeText(MainActivity.this, "Aucun navigateur sur ce téléphone.", Toast.LENGTH_LONG).show();
                    }
                }
                return true;                                // rien d'autre que la page de l'application
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
                String u = q.getUrl().toString();
                if (u.startsWith("blob:") || u.startsWith("data:")) return null;
                if ("https".equals(q.getUrl().getScheme()) && SERVEURS.contains(q.getUrl().getHost())) return null;
                try {
                    if (u.startsWith(ADRESSE)) {
                        String nom = q.getUrl().getPath().substring(1);
                        return new WebResourceResponse(nom.endsWith(".html") ? "text/html" : "application/octet-stream", nom.endsWith(".html") ? "utf-8" : null, getAssets().open(nom));
                    }
                } catch (IOException e) {
                    // pas dans l'application : réponse vide ci-dessous
                }
                WebResourceResponse vide = new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
                vide.setStatusCodeAndReasonPhrase(404, "Absent");
                return vide;
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                Toast.makeText(MainActivity.this, "Mémoire insuffisante : choisis une qualité moins fine.", Toast.LENGTH_LONG).show();
                ((ViewGroup) v.getParent()).removeView(v);
                v.destroy();
                vue = null;
                recreate();
                return true;
            }
        });
        vue.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> retour, FileChooserParams p) {
                if (attente != null) attente.onReceiveValue(null);
                attente = retour;
                try {
                    startActivityForResult(p.createIntent(), CHOIX_PHOTO);
                } catch (ActivityNotFoundException e) {
                    attente = null;
                    return false;
                }
                return true;
            }
        });
        setContentView(vue);
        vue.loadUrl(ADRESSE + "index.html");
    }

    @Override
    protected void onActivityResult(int demande, int resultat, Intent donnees) {
        super.onActivityResult(demande, resultat, donnees);
        if (demande != CHOIX_PHOTO || attente == null) return;
        attente.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultat, donnees));
        attente = null;
    }

    @Override
    protected void onDestroy() {
        if (vue != null) vue.destroy();
        super.onDestroy();
    }

    /** Appelé par la page (app.js, ecrireTelephone) : écrit un fichier par morceaux dans Téléchargements. */
    private final class Telephone {
        private Uri fichier;
        private String type;
        private OutputStream flux;

        @JavascriptInterface
        public synchronized boolean ouvrir(String nom) {
            fermer(false);
            // Le type exact permet à Android d'écrire « nom (1).stl » plutôt que « nom.stl (1) » quand le fichier existe déjà.
            type = MimeTypeMap.getSingleton().getMimeTypeFromExtension(nom.substring(nom.lastIndexOf('.') + 1));
            if (type == null) type = "application/octet-stream";
            try {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, nom);
                v.put(MediaStore.MediaColumns.MIME_TYPE, type);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                fichier = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (fichier != null) flux = getContentResolver().openOutputStream(fichier);
            } catch (IOException | RuntimeException e) {
                // refusé par le téléphone : la page affiche l'échec
            }
            return flux != null;
        }

        @JavascriptInterface
        public synchronized boolean ecrire(String base64) {
            try {
                flux.write(Base64.decode(base64, Base64.DEFAULT));
                return true;
            } catch (IOException | RuntimeException e) {
                return false;
            }
        }

        /** Termine le fichier et rend son vrai nom (Android ajoute « (1) » s'il existe déjà), ou "" en cas d'échec. */
        @JavascriptInterface
        public synchronized String fermer(boolean garder) {
            OutputStream f = flux;
            flux = null;
            if (f == null) return "";
            try {
                f.close();
                if (garder) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.IS_PENDING, 0);
                    getContentResolver().update(fichier, v, null, null);
                    try (Cursor c = getContentResolver().query(fichier, new String[]{MediaStore.MediaColumns.DISPLAY_NAME}, null, null, null)) {
                        if (c != null && c.moveToFirst()) return c.getString(0);
                    }
                }
            } catch (IOException | RuntimeException e) {
                // disque plein, par exemple : le fichier incomplet est effacé ci-dessous
            }
            getContentResolver().delete(fichier, null, null);
            return "";
        }

        /** Garde l'écran allumé pendant une sculpture : en veille, Android couperait la connexion. */
        @JavascriptInterface
        public void veille(boolean garder) {
            runOnUiThread(new Runnable() {                  // pas de lambda ici : fabriquer.sh ne sait pas les convertir pour Android
                @Override
                public void run() {
                    if (garder) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }

        @JavascriptInterface
        public synchronized void partager() {
            if (fichier == null) return;
            Intent envoi = new Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, fichier)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(Intent.createChooser(envoi, "Envoyer le fichier"));
        }
    }
}
