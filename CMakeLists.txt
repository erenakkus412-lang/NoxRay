cmake_minimum_required(VERSION 3.16)
project(Nexora CXX RC)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
add_definitions(-DUNICODE -D_UNICODE -DNOMINMAX -DWIN32_LEAN_AND_MEAN -D_WIN32_WINNT=0x0A00 -DWINVER=0x0A00)
if(MSVC)
  add_compile_options(/utf-8 /EHsc /W3)
else()
  add_compile_options(-finput-charset=UTF-8 -Wall)
  add_link_options(-municode -mwindows -static-libgcc -static-libstdc++)
endif()

set(COMMON src/common/consent.cpp src/common/permissions.cpp src/common/permissions_generated.cpp)
set(LIBS ws2_32 bcrypt gdiplus comctl32 uxtheme msimg32 shell32 ole32 gdi32 user32 advapi32 winmm mf mfplat mfreadwrite mfuuid shlwapi oleaut32 uuid)

add_executable(NexoraHost WIN32 ${COMMON} src/host/main_host.cpp src/host/handlers.cpp src/host/overlay.cpp
               src/host/consent_dialog.cpp src/host/host.rc)
target_link_libraries(NexoraHost ${LIBS})

add_executable(NexoraAdmin WIN32 ${COMMON} src/admin/main_admin.cpp src/admin/admin.rc)
target_link_libraries(NexoraAdmin ${LIBS})

# Tasinabilir birim testi (Windows disinda da calisir)
add_executable(nexora_tests EXCLUDE_FROM_ALL tests/test_consent.cpp ${COMMON})

# assets klasorunu exe'lerin yanina kopyala
foreach(t NexoraHost NexoraAdmin)
  add_custom_command(TARGET ${t} POST_BUILD
    COMMAND ${CMAKE_COMMAND} -E copy_directory ${CMAKE_SOURCE_DIR}/assets $<TARGET_FILE_DIR:${t}>/assets)
endforeach()
